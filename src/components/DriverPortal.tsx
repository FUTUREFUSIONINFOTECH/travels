import React, {useEffect, useMemo, useState} from 'react';
import {
  CalendarCheck,
  Navigation,
  Wallet,
  UserCheck,
  Settings,
  KeyRound,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  LogOut,
  Building2,
  ShieldCheck,
  FastForward,
  Save,
  Phone,
  Star,
  Power,
  TrendingUp,
  Pencil,
  Camera,
  X,
} from 'lucide-react';
import type {Booking, Driver, Vehicle, WalletTransaction} from '../types';
import {compressImageFile, formatMoney} from '../utils/geo';
import {LiveRouteMap} from './LiveRouteMap';
import {PWAInstallButton} from './PWAInstallButton';
import {ThemePicker} from './ThemePicker';
import type {ActiveThemeConfig} from '../utils/theme';
import {runOrQueueMutation} from '../utils/offlineSync';
import {MobileStandFrame} from './DeviceStands';
import {AppLogo} from './AppLogo';

interface DriverPortalProps {
  driver: Driver;
  vehicles: Vehicle[];
  bookings: Booking[];
  transactions: WalletTransaction[];
  theme: ActiveThemeConfig;
  onThemeChange: (next: ActiveThemeConfig) => void;
  onRefresh: () => Promise<void>;
  onSignOut: () => void;
}

type DriverTab = 'Today' | 'Trip' | 'Wallet' | 'Settings' | 'Profile';

export const DriverPortal: React.FC<DriverPortalProps> = ({
  driver,
  vehicles,
  bookings,
  transactions,
  theme,
  onThemeChange,
  onRefresh,
  onSignOut,
}) => {
  const [tab, setTab] = useState<DriverTab>('Today');
  const [otpInput, setOtpInput] = useState('');
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Driver Settings state
  const [sAvailability, setSAvailability] = useState(driver.availability);
  const [sPhone, setSPhone] = useState(driver.phone);
  const [sBankName, setSBankName] = useState(driver.bankName);
  const [sBankAcc, setSBankAcc] = useState(driver.bankAccountNumber);
  const [sBankIfsc, setSBankIfsc] = useState(driver.bankIfsc);
  const [sNewPassword, setSNewPassword] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Driver Profile Edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [pName, setPName] = useState(driver.name);
  const [pPhone, setPPhone] = useState(driver.phone);
  const [pPhotoUrl, setPPhotoUrl] = useState(driver.photoUrl || '');
  const [pLicense, setPLicense] = useState(driver.licenseNumber);
  const [pAadhaar, setPAadhaar] = useState(driver.aadhaarNumber);
  const [pPan, setPPan] = useState(driver.panNumber || '');
  const [pBankName, setPBankName] = useState(driver.bankName);
  const [pBankAcc, setPBankAcc] = useState(driver.bankAccountNumber);
  const [pBankIfsc, setPBankIfsc] = useState(driver.bankIfsc);
  const [pNewPassword, setPNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    setSAvailability(driver.availability);
    setSPhone(driver.phone);
    setSBankName(driver.bankName);
    setSBankAcc(driver.bankAccountNumber);
    setSBankIfsc(driver.bankIfsc);
    setPName(driver.name);
    setPPhone(driver.phone);
    setPPhotoUrl(driver.photoUrl || '');
    setPLicense(driver.licenseNumber);
    setPAadhaar(driver.aadhaarNumber);
    setPPan(driver.panNumber || '');
    setPBankName(driver.bankName);
    setPBankAcc(driver.bankAccountNumber);
    setPBankIfsc(driver.bankIfsc);
  }, [driver]);

  const driverBookings = useMemo(
    () => bookings.filter((b) => b.driverId === driver.id),
    [bookings, driver.id],
  );

  const waitingTrips = driverBookings.filter((b) => b.status === 'Waiting Driver');
  const confirmedTrips = driverBookings.filter((b) => b.status === 'Confirmed');
  const onTripList = driverBookings.filter((b) => b.status === 'On Trip');
  const completedTrips = driverBookings.filter((b) => b.status === 'Completed');

  const activeTripForOtp =
    driverBookings.find((b) => b.id === selectedTripId) ||
    onTripList[0] ||
    confirmedTrips[0] ||
    waitingTrips[0] ||
    null;

  const assignedVehicle = vehicles.find((v) => v.id === driver.assignedVehicleId);
  const myTransactions = useMemo(
    () => transactions.filter((t) => t.driverId === driver.id),
    [transactions, driver.id],
  );

  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const earningsStats = useMemo(() => {
    const todayTrips = completedTrips.filter(
      (b) => b.date === todayIsoDate || (b.ratedAt && b.ratedAt.slice(0, 10) === todayIsoDate),
    );
    const todayEarnings = todayTrips.length * (driver.perTripSalary + driver.completionBonus);
    const ratedTrips = completedTrips.filter((b) => typeof b.rating === 'number');
    const ratingCount = driver.ratingCount ?? ratedTrips.length;
    const ratingAvg =
      driver.ratingAvg ??
      (ratedTrips.length > 0
        ? Number(
            (ratedTrips.reduce((s, b) => s + (b.rating || 0), 0) / ratedTrips.length).toFixed(1),
          )
        : 0);
    return {
      todayCount: todayTrips.length,
      todayEarnings,
      ratingAvg,
      ratingCount,
      ratedTripsCount: ratedTrips.length,
    };
  }, [completedTrips, driver, todayIsoDate]);

  const handleQuickToggleAvailability = async () => {
    if (driver.availability === 'On Trip') {
      showToast('Complete your active trip before switching Offline.');
      return;
    }
    const nextStatus = driver.availability === 'Offline' ? 'Free' : 'Offline';
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/drivers/${driver.id}`,
        method: 'PATCH',
        body: {availability: nextStatus},
        label: `Switch status to ${nextStatus === 'Free' ? 'Online' : 'Offline'}`,
        role: 'Driver',
        optimisticKind: 'update-driver',
        meta: {driverId: driver.id},
      });
      if (result.ok) {
        await onRefresh();
        showToast(
          nextStatus === 'Free'
            ? 'You are now Online and ready for bookings.'
            : 'You are now Offline. New bookings paused.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleDriverResponse = async (
    bookingId: string,
    action: 'confirm' | 'cancel',
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${bookingId}/driver-response`,
        method: 'POST',
        body: {
          action,
          reason:
            action === 'cancel'
              ? 'Driver delayed on prior drop — returned for Super Admin reassignment'
              : undefined,
        },
        label:
          action === 'confirm'
            ? `Confirm trip ${bookingId}`
            : `Return delayed trip ${bookingId}`,
        role: 'Driver',
        optimisticKind: 'driver-response',
        meta: {bookingId},
      });
      if (result.ok) {
        await onRefresh();
        const suffix = result.offlineQueued ? ' (Saved offline — auto-syncs online)' : '';
        showToast(
          action === 'confirm'
            ? `Trip ${bookingId} confirmed. Ask customer for OTP at pickup.${suffix}`
            : `Trip ${bookingId} cancelled & returned to Super Admin for reassignment.${suffix}`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTripForOtp) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${activeTripForOtp.id}/verify-otp`,
        method: 'POST',
        body: {otp: otpInput},
        label: `Verify OTP & start ${activeTripForOtp.id}`,
        role: 'Driver',
        optimisticKind: 'verify-otp',
        meta: {bookingId: activeTripForOtp.id},
        offlineValidator: (state) => {
          const b = state.bookings.find((item) => item.id === activeTripForOtp.id);
          if (!b?.otp || otpInput.trim() !== b.otp) {
            return 'Incorrect 4-digit customer OTP. Ask passenger to check their app.';
          }
          return null;
        },
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'OTP did not match.');
        return;
      }
      setOtpInput('');
      await onRefresh();
      showToast(
        result.offlineQueued
          ? `OTP verified offline! Trip ${activeTripForOtp.id} started — will sync when online.`
          : `OTP verified! Trip ${activeTripForOtp.id} is now On Trip.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceProgress = async (bookingId: string) => {
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${bookingId}/progress`,
        method: 'POST',
        label: `Update route progress (${bookingId})`,
        role: 'Driver',
        optimisticKind: 'advance-progress',
        meta: {bookingId},
      });
      await onRefresh();
      showToast(
        result.offlineQueued
          ? 'Route progress saved offline — will sync when online.'
          : 'Live route position updated.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteTrip = async (bookingId: string) => {
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${bookingId}/complete`,
        method: 'POST',
        label: `Complete trip ${bookingId}`,
        role: 'Driver',
        optimisticKind: 'complete-trip',
        meta: {bookingId},
      });
      if (result.ok) {
        await onRefresh();
        const pay = formatMoney(driver.perTripSalary + driver.completionBonus);
        showToast(
          result.offlineQueued
            ? `Trip completed offline! ${pay} queued for Wallet sync when online.`
            : `Trip completed! ${pay} credited to your Wallet.`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0) {
      setErrorMsg('Enter an amount to withdraw.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/drivers/${driver.id}/withdraw`,
        method: 'POST',
        body: {amount: amt},
        label: `Withdraw ${formatMoney(amt)}`,
        role: 'Driver',
        optimisticKind: 'withdraw-wallet',
        meta: {driverId: driver.id},
        offlineValidator: (state) => {
          const d = state.drivers.find((item) => item.id === driver.id);
          if (!d || amt > d.walletBalance) {
            return 'Withdrawal amount exceeds available wallet balance.';
          }
          return null;
        },
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Withdrawal failed.');
        return;
      }
      setWithdrawAmount('');
      await onRefresh();
      showToast(
        result.offlineQueued
          ? `Withdrawal of ${formatMoney(amt)} queued offline — transfers automatically once online.`
          : `${formatMoney(amt)} transferred to ${driver.bankName} ****${driver.bankAccountNumber.slice(-4)}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDriverSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/drivers/${driver.id}`,
        method: 'PATCH',
        body: {
          availability:
            driver.availability === 'On Trip'
              ? undefined
              : sAvailability === 'Offline'
                ? 'Offline'
                : 'Free',
          phone: sPhone,
          bankName: sBankName,
          bankAccountNumber: sBankAcc,
          bankIfsc: sBankIfsc,
          password: sNewPassword.trim() || undefined,
        },
        label: 'Update driver settings',
        role: 'Driver',
        optimisticKind: 'update-driver',
        meta: {driverId: driver.id},
      });
      if (result.ok) {
        setSNewPassword('');
        await onRefresh();
        showToast(
          result.offlineQueued
            ? 'Driver settings saved offline — will auto-sync when online.'
            : 'Driver settings updated.',
        );
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDriverPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.85);
      setPPhotoUrl(dataUrl);
      setProfileError(null);
    } catch {
      setProfileError('Could not process profile photo. Please try another image.');
    }
  };

  const handleSaveDriverProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/drivers/${driver.id}`,
        method: 'PATCH',
        body: {
          name: pName,
          phone: pPhone,
          photoUrl: pPhotoUrl,
          licenseNumber: pLicense,
          aadhaarNumber: pAadhaar,
          panNumber: pPan,
          bankName: pBankName,
          bankAccountNumber: pBankAcc,
          bankIfsc: pBankIfsc,
          password: pNewPassword.trim() || undefined,
        },
        label: 'Update driver profile',
        role: 'Driver',
        optimisticKind: 'update-driver',
        meta: {driverId: driver.id},
      });
      if (!result.ok) {
        setProfileError(result.error || 'Could not update profile.');
        return;
      }
      setPNewPassword('');
      setEditingProfile(false);
      await onRefresh();
      showToast(
        result.offlineQueued
          ? 'Profile changes saved offline — will auto-sync when online.'
          : 'Driver profile updated successfully.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const renderAvatar = (sizeClass = 'w-10 h-10') =>
    driver.photoUrl ? (
      <img
        src={driver.photoUrl}
        alt={driver.name}
        className={`${sizeClass} rounded-xl object-cover border border-slate-200 shrink-0`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-xl bg-blue-50 text-[var(--tg-accent)] flex items-center justify-center font-display font-bold text-base shrink-0`}
      >
        {driver.name.charAt(0)}
      </div>
    );

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-2.5 sm:px-6 py-3 sm:py-6">
      {toast && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+112px)] sm:top-20 inset-x-3 sm:left-auto sm:right-4 z-50 bg-[var(--tg-primary)] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 sm:max-w-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-5 lg:gap-8 items-start">
        {/* LEFT: Driver Mobile App inside clean phone frame (no stand) */}
        <MobileStandFrame deviceLabel="Driver Mobile App">
          <div className="flex flex-col flex-1 min-h-0">
          <div className="bg-white px-3.5 py-2.5 min-h-[66px] border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <AppLogo size="xs" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#64748B] truncate">
                  {driver.availability} · Driver App
                </p>
                <h2 className="font-display text-sm font-bold text-[#111B2B] truncate">
                  {driver.name}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={busy || driver.availability === 'On Trip'}
                onClick={handleQuickToggleAvailability}
                title={
                  driver.availability === 'On Trip'
                    ? 'On Trip — finish ride first'
                    : 'Toggle Online / Offline'
                }
                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap disabled:opacity-70 ${
                  driver.availability === 'Offline'
                    ? 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
                    : driver.availability === 'On Trip'
                      ? 'bg-blue-50 text-[var(--tg-accent)]'
                      : 'bg-emerald-50 text-[#14845A] hover:bg-emerald-100'
                }`}
              >
                <Power className="w-3 h-3" />
                <span>{driver.availability === 'Offline' ? 'Offline' : 'Online'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('Wallet')}
                className="font-mono text-xs font-bold text-[#14845A] bg-emerald-50 px-2.5 py-1.5 rounded-lg tabular-nums cursor-pointer"
              >
                {formatMoney(driver.walletBalance)}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {tab === 'Today' && (
              <>
                <div className="tg-hero-sheen text-white rounded-2xl p-4 space-y-3 shadow-[0_12px_28px_-14px_rgba(15,23,42,0.4)]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-white/75">Wallet Balance</p>
                      <p className="font-mono text-2xl font-bold tabular-nums mt-0.5">
                        {formatMoney(driver.walletBalance)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-white/70">Per Trip + Bonus</p>
                      <p className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                        {formatMoney(driver.perTripSalary)} + {formatMoney(driver.completionBonus)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-white/15 text-center">
                    <div>
                      <p className="font-mono text-sm font-bold tabular-nums">{waitingTrips.length}</p>
                      <p className="text-[10px] text-white/70">Waiting</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold tabular-nums">{confirmedTrips.length}</p>
                      <p className="text-[10px] text-white/70">Confirmed</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold tabular-nums">{onTripList.length}</p>
                      <p className="text-[10px] text-white/70">On Trip</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold tabular-nums">{driver.tripsCompleted}</p>
                      <p className="text-[10px] text-white/70">Done</p>
                    </div>
                  </div>
                </div>

                {/* Daily Earnings & Rating Strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Today&apos;s Earnings</span>
                      <TrendingUp className="w-3.5 h-3.5 text-[#14845A]" />
                    </div>
                    <p className="font-mono text-lg font-bold text-[#111B2B] tabular-nums mt-1">
                      {formatMoney(earningsStats.todayEarnings)}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      {earningsStats.todayCount} trips completed today
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Driver Rating</span>
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    </div>
                    <p className="font-mono text-lg font-bold text-[#111B2B] tabular-nums mt-1">
                      {earningsStats.ratingAvg > 0 ? earningsStats.ratingAvg.toFixed(1) : 'New'}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      {earningsStats.ratingCount} customer reviews
                    </p>
                  </div>
                </div>

                {waitingTrips.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#111B2B]">
                      Waiting Confirmation ({waitingTrips.length})
                    </h3>
                    {waitingTrips.map((b) => (
                      <div
                        key={b.id}
                        className="bg-white border border-indigo-200 rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-[#111B2B]">
                            {b.id} · {b.tripType}
                          </span>
                          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                            Waiting Confirmation
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#111B2B]">
                            {b.from} → {b.to}
                          </p>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {b.date} · {b.pickupTime} – {b.endPickupTime} · {b.billableKm} km
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-[#475569] truncate">
                              Passenger: {b.customerName} ({b.customerPhone})
                            </p>
                            <a
                              href={`tel:${b.customerPhone}`}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-[10px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap"
                            >
                              <Phone className="w-3 h-3" />
                              <span>Call</span>
                            </a>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDriverResponse(b.id, 'confirm')}
                            className="h-10 rounded-xl bg-[#14845A] hover:bg-[#0F6E4A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Confirm Trip</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDriverResponse(b.id, 'cancel')}
                            className="h-10 rounded-xl bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Delayed / Cancel</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[#111B2B]">
                    Assigned & Active Rides
                  </h3>
                  {onTripList.length === 0 && confirmedTrips.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center text-xs text-[#64748B]">
                      No confirmed or live rides right now. Check waiting requests above or wait for Super Admin dispatch.
                    </div>
                  ) : (
                    [...onTripList, ...confirmedTrips].map((b) => (
                      <div
                        key={b.id}
                        className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-[#111B2B]">
                            {b.id}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                              b.status === 'On Trip'
                                ? 'bg-emerald-50 text-[#14845A]'
                                : 'bg-blue-50 text-[var(--tg-accent)]'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#111B2B]">
                              {b.from} → {b.to}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {b.date} · {b.pickupTime} · {b.customerName}
                            </p>
                            {b.bookingCategory && b.bookingCategory !== 'City Ride' && (
                              <span className="inline-block mt-1 text-[10px] font-semibold text-[var(--tg-accent)] bg-[var(--tg-accent-soft)] px-2 py-0.5 rounded">
                                {b.bookingCategory}
                                {b.rentalPackageLabel ? ` · ${b.rentalPackageLabel}` : ''}
                              </span>
                            )}
                          </div>
                          <a
                            href={`tel:${b.customerPhone}`}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-[10px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Call</span>
                          </a>
                        </div>

                        {b.status === 'Confirmed' && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTripId(b.id);
                                setTab('Trip');
                              }}
                              className="h-10 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Enter OTP</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDriverResponse(b.id, 'cancel')}
                              className="h-10 rounded-xl bg-slate-100 hover:bg-red-50 text-[#475569] hover:text-[#DC2626] text-xs font-semibold cursor-pointer"
                            >
                              Can&apos;t Make It
                            </button>
                          </div>
                        )}

                        {b.status === 'On Trip' && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleAdvanceProgress(b.id)}
                              disabled={busy}
                              className="h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Update GPS ({b.liveProgress}%)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCompleteTrip(b.id)}
                              disabled={busy}
                              className="h-10 rounded-xl bg-[#14845A] hover:bg-[#0F6E4A] text-white text-xs font-semibold cursor-pointer"
                            >
                              Complete Trip
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {tab === 'Trip' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111B2B]">
                    Start or Complete Trip
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Verify the customer&apos;s 4-digit OTP before departing
                  </p>
                </div>

                {activeTripForOtp ? (
                  <>
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                          {activeTripForOtp.id}
                        </span>
                        <span className="text-xs font-semibold text-[#111B2B]">
                          {activeTripForOtp.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#111B2B]">
                        {activeTripForOtp.from} → {activeTripForOtp.to}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#64748B] truncate">
                          Customer: {activeTripForOtp.customerName} ({activeTripForOtp.customerPhone})
                        </p>
                        <a
                          href={`tel:${activeTripForOtp.customerPhone}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-[11px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </a>
                      </div>
                    </div>

                    {activeTripForOtp.status === 'Confirmed' && (
                      <form
                        onSubmit={handleVerifyOtp}
                        className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4"
                      >
                        <div className="w-12 h-12 rounded-xl bg-blue-50 text-[var(--tg-accent)] flex items-center justify-center mx-auto">
                          <KeyRound className="w-6 h-6" />
                        </div>
                        <div className="text-center">
                          <h4 className="font-display text-base font-bold text-[#111B2B]">
                            Enter Customer OTP
                          </h4>
                          <p className="text-xs text-[#64748B] mt-1">
                            The 4-digit OTP is visible on the customer&apos;s app. Ask the passenger at pickup.
                          </p>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="••••"
                          className="w-full h-14 rounded-xl bg-slate-50 border border-slate-200 text-center font-mono text-2xl font-bold tracking-[0.5em] text-[#111B2B] focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)]"
                        />
                        {errorMsg && (
                          <p className="text-xs text-[#DC2626] bg-red-50 rounded-lg px-3 py-2 text-center">
                            {errorMsg}
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={busy || otpInput.length < 4}
                          className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          Verify OTP & Start Trip
                        </button>
                      </form>
                    )}

                    {activeTripForOtp.status === 'On Trip' && (
                      <div className="space-y-3">
                        <LiveRouteMap booking={activeTripForOtp} heightClass="h-52" />
                        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#64748B]">Route Progress</span>
                            <span className="font-mono font-bold text-[#14845A] tabular-nums">
                              {activeTripForOtp.liveProgress}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#14845A] transition-all"
                              style={{width: `${activeTripForOtp.liveProgress}%`}}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAdvanceProgress(activeTripForOtp.id)}
                              className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-xs font-semibold cursor-pointer"
                            >
                              Advance +20%
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCompleteTrip(activeTripForOtp.id)}
                              className="h-11 rounded-xl bg-[#14845A] hover:bg-[#0F6E4A] text-white text-xs font-semibold cursor-pointer"
                            >
                              Complete & Earn {formatMoney(driver.perTripSalary + driver.completionBonus)}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTripForOtp.status === 'Waiting Driver' && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center space-y-3">
                        <p className="text-xs text-[#475569]">
                          This trip is awaiting your confirmation before OTP pickup.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleDriverResponse(activeTripForOtp.id, 'confirm')}
                            className="h-10 rounded-xl bg-[#14845A] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm Trip
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDriverResponse(activeTripForOtp.id, 'cancel')}
                            className="h-10 rounded-xl bg-red-50 text-[#DC2626] text-xs font-semibold cursor-pointer"
                          >
                            Delay / Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-[#64748B]">
                    No active trip assigned right now.
                  </div>
                )}
              </div>
            )}

            {tab === 'Wallet' && (
              <div className="space-y-4">
                <div className="bg-[var(--tg-primary)] text-white rounded-2xl p-5 space-y-3">
                  <p className="text-xs text-blue-200">
                    Available Wallet Balance
                  </p>
                  <p className="font-mono text-3xl font-bold tabular-nums">
                    {formatMoney(driver.walletBalance)}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Salary & trip completion bonuses stay here until you withdraw to your bank.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15 text-xs">
                    <div>
                      <span className="text-slate-300 block">Total Earned</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatMoney(driver.totalEarned)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-300 block">Withdrawn to Bank</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatMoney(driver.totalWithdrawn)}
                      </span>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleWithdraw}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#111B2B]">
                      Withdraw to Bank Account
                    </h4>
                    <Building2 className="w-4 h-4 text-[var(--tg-accent)]" />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-0.5">
                    <p className="font-semibold text-[#111B2B]">{driver.bankName}</p>
                    <p className="font-mono text-[#64748B]">
                      A/C: ****{driver.bankAccountNumber.slice(-4)} · IFSC: {driver.bankIfsc}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={100}
                      max={driver.walletBalance}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="Amount in ₹"
                      className="flex-1 h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm font-semibold text-[#111B2B] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(driver.walletBalance))}
                      className="px-3 h-11 rounded-xl bg-slate-100 text-xs font-semibold text-[#111B2B] cursor-pointer whitespace-nowrap"
                    >
                      Max
                    </button>
                  </div>
                  {errorMsg && (
                    <p className="text-xs text-[#DC2626]">{errorMsg}</p>
                  )}
                  <button
                    type="submit"
                    disabled={busy || driver.walletBalance <= 0}
                    className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Transfer to Bank Account</span>
                  </button>
                </form>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-[#111B2B]">
                    Wallet & Bonus Ledger
                  </h4>
                  {myTransactions.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No transactions yet.</p>
                  ) : (
                    myTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111B2B] truncate">
                            {tx.type}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {tx.description}
                          </p>
                          <p className="text-[10px] text-slate-400">{tx.timestamp}</p>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums shrink-0 ${
                            tx.amount >= 0 ? 'text-[#14845A]' : 'text-[#111B2B]'
                          }`}
                        >
                          {tx.amount >= 0 ? '+' : ''}
                          {formatMoney(tx.amount)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'Settings' && (
              <form onSubmit={handleSaveDriverSettings} className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111B2B]">
                    Driver Settings
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Control shift availability, bank payout details, and password
                  </p>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-[#111B2B]">Shift Availability</h4>
                  {driver.availability === 'On Trip' ? (
                    <p className="text-xs text-[#14845A] font-medium">
                      Currently On Trip — finish your active ride before going Offline.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                      {(['Free', 'Offline'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setSAvailability(status)}
                          className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                            sAvailability === status
                              ? 'bg-white text-[#111B2B] shadow-xs'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {status === 'Free' ? 'Free (On Duty)' : 'Offline (Break)'}
                        </button>
                      ))}
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={sPhone}
                      onChange={(e) => setSPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                    />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-[#111B2B]">Bank Payout Account</h4>
                  <div>
                    <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={sBankName}
                      onChange={(e) => setSBankName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        Account Number
                      </label>
                      <input
                        type="text"
                        value={sBankAcc}
                        onChange={(e) => setSBankAcc(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        value={sBankIfsc}
                        onChange={(e) => setSBankIfsc(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2">
                  <label className="text-xs font-bold text-[#111B2B] block">
                    Change Login Password (Optional)
                  </label>
                  <input
                    type="password"
                    value={sNewPassword}
                    onChange={(e) => setSNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>

                <ThemePicker theme={theme} onChange={onThemeChange} />

                <PWAInstallButton variant="card" />

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </form>
            )}

            {tab === 'Profile' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-3">
                  {renderAvatar('w-12 h-12')}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-bold text-[#111B2B] truncate">
                        {driver.name}
                      </h4>
                      <ShieldCheck className="w-4 h-4 text-[#14845A] shrink-0" />
                    </div>
                    <p className="text-xs text-[#64748B] truncate">
                      @{driver.username} · {driver.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingProfile) {
                        setPName(driver.name);
                        setPPhone(driver.phone);
                        setPPhotoUrl(driver.photoUrl || '');
                        setPLicense(driver.licenseNumber);
                        setPAadhaar(driver.aadhaarNumber);
                        setPPan(driver.panNumber || '');
                        setPBankName(driver.bankName);
                        setPBankAcc(driver.bankAccountNumber);
                        setPBankIfsc(driver.bankIfsc);
                        setPNewPassword('');
                        setProfileError(null);
                      }
                      setEditingProfile((prev) => !prev);
                    }}
                    className="h-9 px-3 rounded-xl bg-[var(--tg-accent-soft)] hover:bg-[var(--tg-accent)] hover:text-white text-[var(--tg-accent)] text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    {editingProfile ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                    <span>{editingProfile ? 'Cancel' : 'Edit'}</span>
                  </button>
                </div>

                {editingProfile ? (
                  <form
                    onSubmit={handleSaveDriverProfile}
                    className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3"
                  >
                    <h4 className="font-display text-sm font-bold text-[#111B2B]">
                      Edit Driver Profile
                    </h4>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {pPhotoUrl ? (
                          <img
                            src={pPhotoUrl}
                            alt="Driver preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Camera className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs font-semibold text-[#111B2B]">Profile Photo</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <label className="px-2.5 py-1.5 rounded-lg bg-[var(--tg-accent)] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                            <Camera className="w-3 h-3" />
                            <span>{pPhotoUrl ? 'Change' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleDriverPhotoChange}
                              className="hidden"
                            />
                          </label>
                          {pPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => setPPhotoUrl('')}
                              className="text-[11px] font-semibold text-[#DC2626] cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={pPhone}
                        onChange={(e) => setPPhone(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-[#111B2B]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-100">
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Driving License
                        </label>
                        <input
                          type="text"
                          required
                          value={pLicense}
                          onChange={(e) => setPLicense(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                            Aadhaar
                          </label>
                          <input
                            type="text"
                            required
                            value={pAadhaar}
                            onChange={(e) => setPAadhaar(e.target.value)}
                            className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                            PAN (Optional)
                          </label>
                          <input
                            type="text"
                            value={pPan}
                            onChange={(e) => setPPan(e.target.value)}
                            className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-100">
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Bank Name
                        </label>
                        <input
                          type="text"
                          value={pBankName}
                          onChange={(e) => setPBankName(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                            Account Number
                          </label>
                          <input
                            type="text"
                            value={pBankAcc}
                            onChange={(e) => setPBankAcc(e.target.value)}
                            className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                            IFSC Code
                          </label>
                          <input
                            type="text"
                            value={pBankIfsc}
                            onChange={(e) => setPBankIfsc(e.target.value)}
                            className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        New Password (Optional)
                      </label>
                      <input
                        type="password"
                        value={pNewPassword}
                        onChange={(e) => setPNewPassword(e.target.value)}
                        placeholder="Leave blank to keep current"
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>

                    {profileError && <p className="text-xs text-[#DC2626]">{profileError}</p>}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingProfile(false)}
                        className="flex-1 h-10 rounded-xl bg-slate-100 text-xs font-semibold text-[#475569] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="flex-1 h-10 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 text-xs">
                    <h4 className="font-bold text-[#111B2B] mb-2">
                      Verified KYC &amp; Payroll Details
                    </h4>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B]">Driving License</span>
                      <span className="font-mono font-semibold text-[#111B2B] text-right">
                        {driver.licenseNumber}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B]">Aadhaar Number</span>
                      <span className="font-mono font-semibold text-[#111B2B] text-right">
                        {driver.aadhaarNumber}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B]">PAN Number</span>
                      <span className="font-mono font-semibold text-[#111B2B] text-right">
                        {driver.panNumber || 'Not submitted'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[#64748B]">Bank Account</span>
                      <span className="font-mono font-semibold text-[#111B2B] text-right">
                        {driver.bankName} · ****{driver.bankAccountNumber.slice(-4)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B]">Assigned Vehicle</span>
                      <span className="font-mono font-semibold text-[var(--tg-accent)] text-right">
                        {assignedVehicle
                          ? `${assignedVehicle.name} (${assignedVehicle.registrationNumber})`
                          : driver.assignedVehicleId}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#DC2626] hover:bg-red-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>

          <nav className="bg-white border-t border-slate-200 grid grid-cols-5 h-16 shrink-0">
            {(
              [
                {id: 'Today', icon: CalendarCheck, label: 'Today'},
                {id: 'Trip', icon: Navigation, label: 'Trip OTP'},
                {id: 'Wallet', icon: Wallet, label: 'Wallet'},
                {id: 'Settings', icon: Settings, label: 'Settings'},
                {id: 'Profile', icon: UserCheck, label: 'Profile'},
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                    active ? 'text-[var(--tg-accent)]' : 'text-[#64748B] hover:text-[#111B2B]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-semibold">{item.label}</span>
                </button>
              );
            })}
          </nav>
          </div>
        </MobileStandFrame>

        {/* RIGHT (Desktop Companion Panel) */}
        <div className="hidden lg:flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {renderAvatar('w-12 h-12')}
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111B2B]">
                    Driver Shift Overview — {driver.name}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Vehicle: {assignedVehicle?.name} ({assignedVehicle?.registrationNumber}) ·{' '}
                    {driver.totalDistanceKm.toLocaleString('en-IN')} km lifetime distance
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-[#14845A]">
                Status: {driver.availability}
              </span>
            </div>

            <LiveRouteMap booking={activeTripForOtp} heightClass="h-64" />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h4 className="font-display text-base font-bold text-[#111B2B]">
              Recent Completed Trips ({completedTrips.length})
            </h4>
            {completedTrips.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                Completed trips will appear here along with salary and bonus payouts.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#64748B]">
                      <th className="py-2 font-semibold">Booking ID</th>
                      <th className="py-2 font-semibold">Route</th>
                      <th className="py-2 font-semibold">Date</th>
                      <th className="py-2 font-semibold text-right">Distance</th>
                      <th className="py-2 font-semibold">Rating</th>
                      <th className="py-2 font-semibold text-right">Salary + Bonus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {completedTrips.map((b) => (
                      <tr key={b.id} className="h-11">
                        <td className="font-mono font-semibold text-[#111B2B]">{b.id}</td>
                        <td className="text-[#111B2B]">
                          {b.from} → {b.to}
                        </td>
                        <td className="text-[#64748B] tabular-nums">{b.date}</td>
                        <td className="text-right font-mono tabular-nums">{b.billableKm} km</td>
                        <td className="text-[#475569]">
                          {b.rating ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              {b.rating}
                              {b.reviewComment && (
                                <span className="text-[11px] font-normal text-[#64748B] truncate max-w-[140px]">
                                  · {b.reviewComment}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Pending</span>
                          )}
                        </td>
                        <td className="text-right font-mono font-semibold text-[#14845A] tabular-nums">
                          +{formatMoney(driver.perTripSalary + driver.completionBonus)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
