import React, {useEffect, useMemo, useState} from 'react';
import {
  LayoutGrid,
  ReceiptText,
  CarFront,
  Users,
  Settings,
  Search,
  Plus,
  CheckCircle2,
  UserPlus,
  Truck,
  X,
  LogOut,
  Monitor,
  Smartphone,
  MapPin,
  Wallet,
  Camera,
  Save,
  RotateCcw,
  UserCheck,
  Phone,
  Mail,
  ShieldAlert,
  Handshake,
  TrendingUp,
  Star,
} from 'lucide-react';
import type {
  AppNotification,
  Booking,
  CompanySettings,
  CouponOffer,
  CustomerUser,
  Driver,
  OwnerPayoutRecord,
  OwnerVehicleRequest,
  RentalPackage,
  SosAlert,
  Vehicle,
} from '../types';
import {compressImageFile, formatMoney} from '../utils/geo';
import {LiveRouteMap} from './LiveRouteMap';
import {PWAInstallButton} from './PWAInstallButton';
import {runOrQueueMutation} from '../utils/offlineSync';
import {ThemePicker} from './ThemePicker';
import type {ActiveThemeConfig} from '../utils/theme';
import {MobileStandFrame, MonitorStandFrame} from './DeviceStands';
import {AdminOwnerFleetPanel} from './AdminOwnerFleetPanel';
import {AdminFinancePanel} from './AdminFinancePanel';

interface AdminPortalProps {
  vehicles: Vehicle[];
  drivers: Driver[];
  customers: CustomerUser[];
  bookings: Booking[];
  rentalPackages: RentalPackage[];
  coupons: CouponOffer[];
  ownerRequests: OwnerVehicleRequest[];
  ownerPayouts: OwnerPayoutRecord[];
  sosAlerts: SosAlert[];
  notifications: AppNotification[];
  settings: CompanySettings;
  theme: ActiveThemeConfig;
  onThemeChange: (next: ActiveThemeConfig) => void;
  onRefresh: () => Promise<void>;
  onResetDemo: () => Promise<void>;
  onSignOut: () => void;
}

type AdminSection =
  | 'Overview'
  | 'Bookings'
  | 'Fleet'
  | 'OwnerFleet'
  | 'Drivers'
  | 'Customers'
  | 'Finance'
  | 'Settings';

const statusBadge = (status: Booking['status']) => {
  switch (status) {
    case 'Pending':
      return 'bg-amber-50 text-[#C77B19] border-amber-200';
    case 'Waiting Driver':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Confirmed':
      return 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] border-[var(--tg-accent-soft-border)]';
    case 'On Trip':
      return 'bg-emerald-50 text-[#14845A] border-emerald-200';
    case 'Completed':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-red-50 text-[#DC2626] border-red-200';
  }
};

export const AdminPortal: React.FC<AdminPortalProps> = ({
  vehicles,
  drivers,
  customers,
  bookings,
  rentalPackages,
  coupons,
  ownerRequests,
  ownerPayouts,
  sosAlerts,
  notifications,
  settings,
  theme,
  onThemeChange,
  onRefresh,
  onResetDemo,
  onSignOut,
}) => {
  const [section, setSection] = useState<AdminSection>('Overview');
  const [viewMode, setViewMode] = useState<'web' | 'mobile'>('web');
  const [bookingFilter, setBookingFilter] = useState<string>('All');
  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    vehicles[1]?.id || vehicles[0]?.id || '',
  );
  const [assignBooking, setAssignBooking] = useState<Booking | null>(null);
  const [assignRequireAccept, setAssignRequireAccept] = useState(
    settings.defaultRequireDriverAccept,
  );
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Add Customer form state
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cDefaultPickup, setCDefaultPickup] = useState('');
  const [cEmergencyName, setCEmergencyName] = useState('');
  const [cEmergencyPhone, setCEmergencyPhone] = useState('');
  const [cPassword, setCPassword] = useState('demo123');

  // Add Vehicle form state
  const [vId, setVId] = useState('');
  const [vReg, setVReg] = useState('');
  const [vName, setVName] = useState('');
  const [vType, setVType] = useState<Vehicle['type']>('SUV / MUV');
  const [vYear, setVYear] = useState('2025');
  const [vSeats, setVSeats] = useState('7');
  const [vRate, setVRate] = useState('18');
  const [vBase, setVBase] = useState('500');
  const [vFuel, setVFuel] = useState<Vehicle['fuelType']>('Diesel');
  const [vLuggage, setVLuggage] = useState('6 large bags');
  const [vDesc, setVDesc] = useState('');
  const [vPhotoUrl, setVPhotoUrl] = useState<string>('');

  // Add Driver form state
  const [dName, setDName] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dUsername, setDUsername] = useState('');
  const [dPassword, setDPassword] = useState('');
  const [dPhotoUrl, setDPhotoUrl] = useState<string>('');
  const [dLicense, setDLicense] = useState('');
  const [dAadhaar, setDAadhaar] = useState('');
  const [dPan, setDPan] = useState('');
  const [dBankAcc, setDBankAcc] = useState('');
  const [dBankIfsc, setDBankIfsc] = useState('SBIN0001245');
  const [dBankName, setDBankName] = useState('State Bank of India');
  const [dVehicleId, setDVehicleId] = useState(vehicles[0]?.id || 'TG-V01');
  const [dSalary, setDSalary] = useState('900');
  const [dBonus, setDBonus] = useState('300');

  // Admin Settings state
  const [setCompanyName, setSetCompanyName] = useState(settings.companyName);
  const [setSupportPhone, setSetSupportPhone] = useState(settings.supportPhone);
  const [setSupportEmail, setSetSupportEmail] = useState(settings.supportEmail);
  const [setTwoWayAllowance, setSetTwoWayAllowance] = useState(
    String(settings.twoWayDriverAllowance),
  );
  const [setRequireDriverAccept, setSetRequireDriverAccept] = useState(
    settings.defaultRequireDriverAccept,
  );
  const [setLiveSim, setSetLiveSim] = useState(settings.liveSimulationEnabled);
  const [setOfficeAddress, setSetOfficeAddress] = useState(settings.officeAddress || '');
  const [setExtraKm, setSetExtraKm] = useState(String(settings.defaultExtraKmCharge ?? 14));
  const [setExtraHour, setSetExtraHour] = useState(
    String(settings.defaultExtraHourCharge ?? 200),
  );
  const [setCommission, setSetCommission] = useState(
    String(settings.platformCommissionPercent ?? 15),
  );
  const [setAdminPassword, setSetAdminPassword] = useState('');

  useEffect(() => {
    setSetCompanyName(settings.companyName);
    setSetSupportPhone(settings.supportPhone);
    setSetSupportEmail(settings.supportEmail);
    setSetTwoWayAllowance(String(settings.twoWayDriverAllowance));
    setSetRequireDriverAccept(settings.defaultRequireDriverAccept);
    setSetLiveSim(settings.liveSimulationEnabled);
    setSetOfficeAddress(settings.officeAddress || '');
    setSetExtraKm(String(settings.defaultExtraKmCharge ?? 14));
    setSetExtraHour(String(settings.defaultExtraHourCharge ?? 200));
    setSetCommission(String(settings.platformCommissionPercent ?? 15));
    setAssignRequireAccept(settings.defaultRequireDriverAccept);
  }, [settings]);

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleVehiclePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 720, 0.84);
      setVPhotoUrl(dataUrl);
    } catch {
      setErrorMsg('Could not process vehicle photo. Please try another image.');
    }
  };

  const handleDriverPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.85);
      setDPhotoUrl(dataUrl);
    } catch {
      setErrorMsg('Could not process driver photo. Please try another image.');
    }
  };

  const activeSosAlerts = useMemo(
    () => sosAlerts.filter((a) => a.status === 'Active'),
    [sosAlerts],
  );

  const pendingOwnerRequestsCount = useMemo(
    () =>
      ownerRequests.filter(
        (r) =>
          r.status === 'Pending Review' ||
          r.status === 'Bring to Office' ||
          r.status === 'Inspector Coming',
      ).length,
    [ownerRequests],
  );

  const stats = useMemo(() => {
    const total = bookings.length;
    const assigned = bookings.filter(
      (b) => b.driverId !== null && b.status !== 'Completed' && b.status !== 'Cancelled',
    ).length;
    const onTrip = bookings.filter((b) => b.status === 'On Trip').length;
    const completed = bookings.filter((b) => b.status === 'Completed').length;
    const pending = bookings.filter((b) => b.status === 'Pending').length;
    const freeDrivers = drivers.filter((d) => d.availability === 'Free').length;
    return {total, assigned, onTrip, completed, pending, freeDrivers};
  }, [bookings, drivers]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'All') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const lookupResults = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return [];
    const normQ = q.replace(/\s+/g, '');
    return vehicles
      .filter(
        (v) =>
          v.id.toLowerCase().includes(q) ||
          v.registrationNumber.toLowerCase().replace(/\s+/g, '').includes(normQ) ||
          v.name.toLowerCase().includes(q),
      )
      .map((v) => ({
        vehicle: v,
        activeTrip: bookings.find(
          (b) => b.vehicleId === v.id && (b.status === 'On Trip' || b.status === 'Confirmed'),
        ),
        driver: drivers.find((d) => d.assignedVehicleId === v.id),
      }));
  }, [lookupQuery, vehicles, bookings, drivers]);

  const handleAssignDriver = async (driverId: string) => {
    if (!assignBooking) return;
    setBusy(true);
    try {
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      const result = await runOrQueueMutation({
        url: `/api/bookings/${assignBooking.id}/assign`,
        method: 'POST',
        body: {driverId, requireConfirmation: assignRequireAccept, otp},
        label: `Assign driver to ${assignBooking.id}`,
        role: 'Admin',
        optimisticKind: 'assign-driver',
        meta: {bookingId: assignBooking.id},
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Could not assign driver.');
        return;
      }
      await onRefresh();
      const b = result.data?.booking;
      const suffix = result.offlineQueued ? ' (Saved offline — auto-syncs online)' : '';
      showToast(
        `Driver ${b?.driverName || 'selected'} assigned to ${assignBooking.id}. OTP ${b?.otp || otp} sent to customer.${suffix}`,
      );
      setAssignBooking(null);
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const clientVehicleId = vId.trim() || `TG-V${Date.now().toString().slice(-3)}`;
      const result = await runOrQueueMutation({
        url: '/api/vehicles',
        method: 'POST',
        body: {
          id: clientVehicleId,
          registrationNumber: vReg,
          name: vName,
          type: vType,
          year: Number(vYear),
          seats: Number(vSeats),
          pricePerKm: Number(vRate),
          baseFare: Number(vBase),
          fuelType: vFuel,
          luggageCapacity: vLuggage,
          description: vDesc,
          imageUrl: vPhotoUrl || undefined,
        },
        label: `Register vehicle ${vName || clientVehicleId}`,
        role: 'Admin',
        optimisticKind: 'register-vehicle',
        meta: {clientVehicleId},
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Vehicle registration failed.');
        return;
      }
      await onRefresh();
      setShowAddVehicle(false);
      setVId('');
      setVReg('');
      setVName('');
      setVDesc('');
      setVPhotoUrl('');
      showToast(
        result.offlineQueued
          ? `Vehicle ${vName} (${clientVehicleId}) saved offline — will sync when online.`
          : `Vehicle ${result.data?.vehicle?.name || vName} (${result.data?.vehicle?.id || clientVehicleId}) registered with photo.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const clientDriverId = `DRV-${Date.now().toString().slice(-4)}`;
      const result = await runOrQueueMutation({
        url: '/api/drivers',
        method: 'POST',
        body: {
          id: clientDriverId,
          name: dName,
          phone: dPhone,
          username: dUsername,
          password: dPassword,
          photoUrl: dPhotoUrl || undefined,
          licenseNumber: dLicense,
          aadhaarNumber: dAadhaar,
          panNumber: dPan.trim() || undefined,
          bankAccountNumber: dBankAcc,
          bankIfsc: dBankIfsc,
          bankName: dBankName,
          assignedVehicleId: dVehicleId,
          perTripSalary: Number(dSalary),
          completionBonus: Number(dBonus),
        },
        label: `Register driver ${dName}`,
        role: 'Admin',
        optimisticKind: 'register-driver',
        meta: {clientDriverId},
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Driver registration failed.');
        return;
      }
      await onRefresh();
      setShowAddDriver(false);
      setDName('');
      setDPhone('');
      setDUsername('');
      setDPassword('');
      setDPhotoUrl('');
      setDLicense('');
      setDAadhaar('');
      setDPan('');
      setDBankAcc('');
      showToast(
        result.offlineQueued
          ? `Driver ${dName} saved offline — will sync when online.`
          : `Driver ${result.data?.driver?.name || dName} registered! Login username: ${result.data?.driver?.username || dUsername}`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const clientCustomerId = `CUST-${Date.now().toString().slice(-4)}`;
      const result = await runOrQueueMutation({
        url: '/api/customers',
        method: 'POST',
        body: {
          id: clientCustomerId,
          name: cName,
          phone: cPhone,
          email: cEmail,
          defaultPickup: cDefaultPickup,
          emergencyContactName: cEmergencyName,
          emergencyContactPhone: cEmergencyPhone,
          password: cPassword.trim() || 'demo123',
        },
        label: `Add customer ${cName}`,
        role: 'Admin',
        optimisticKind: 'register-customer',
        meta: {clientCustomerId},
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Customer registration failed.');
        return;
      }
      await onRefresh();
      setShowAddCustomer(false);
      setCName('');
      setCPhone('');
      setCEmail('');
      setCDefaultPickup('');
      setCEmergencyName('');
      setCEmergencyPhone('');
      setCPassword('demo123');
      setSection('Customers');
      showToast(
        result.offlineQueued
          ? `Customer ${cName} saved offline — will sync when online.`
          : `Customer ${result.data?.customer?.name || cName} added to directory.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: '/api/settings',
        method: 'PATCH',
        body: {
          companyName: setCompanyName,
          supportPhone: setSupportPhone,
          supportEmail: setSupportEmail,
          twoWayDriverAllowance: Number(setTwoWayAllowance) || 0,
          defaultRequireDriverAccept: setRequireDriverAccept,
          liveSimulationEnabled: setLiveSim,
          officeAddress: setOfficeAddress.trim() || undefined,
          defaultExtraKmCharge: Number(setExtraKm) || 14,
          defaultExtraHourCharge: Number(setExtraHour) || 200,
          platformCommissionPercent: Number(setCommission) || 15,
          themeId: theme.themeId,
          customAccentColor: theme.customAccentColor,
          adminPassword: setAdminPassword.trim() || undefined,
        },
        label: 'Update company settings',
        role: 'Admin',
        optimisticKind: 'update-settings',
      });
      if (result.ok) {
        setSetAdminPassword('');
        await onRefresh();
        showToast(
          result.offlineQueued
            ? 'Company settings saved offline — will auto-sync when online.'
            : 'Company, theme & operations settings saved.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResolveSos = async (id: string) => {
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/sos/${id}/resolve`,
        method: 'POST',
        label: `Resolve SOS alert ${id}`,
        role: 'Admin',
      });
      if (result.ok) {
        await onRefresh();
        showToast(`SOS alert ${id} marked resolved.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleMarkPaymentPaid = async (b: Booking) => {
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${b.id}/payment`,
        method: 'PATCH',
        body: {paymentStatus: 'Paid', paymentMethod: b.paymentMethod || 'Cash'},
        label: `Mark ${b.id} Paid`,
        role: 'Admin',
      });
      if (result.ok) {
        await onRefresh();
        showToast(`Payment marked Paid for ${b.id}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAdminCancelBooking = async (b: Booking) => {
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: `/api/bookings/${b.id}/cancel`,
        method: 'POST',
        body: {reason: 'Cancelled by Super Admin dispatch', cancelledBy: 'Admin'},
        label: `Cancel booking ${b.id}`,
        role: 'Admin',
      });
      if (result.ok) {
        await onRefresh();
        showToast(`Booking ${b.id} cancelled.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const renderDriverAvatar = (driver: Driver, sizeClass = 'w-10 h-10') =>
    driver.photoUrl ? (
      <img
        src={driver.photoUrl}
        alt={driver.name}
        className={`${sizeClass} rounded-xl object-cover border border-slate-200 shrink-0`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-xl bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] flex items-center justify-center font-display font-bold text-sm shrink-0`}
      >
        {driver.name.charAt(0)}
      </div>
    );

  const renderSettingsForm = () => (
    <form onSubmit={handleSaveSettings} className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#111B2B]">
            Company Profile & Support
          </h3>
          <p className="text-xs text-[#64748B]">
            Shown across Customer Website & App, Driver App, and Super App
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Travels Company Name
            </label>
            <input
              type="text"
              required
              value={setCompanyName}
              onChange={(e) => setSetCompanyName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#111B2B]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Support Helpline
            </label>
            <input
              type="tel"
              value={setSupportPhone}
              onChange={(e) => setSetSupportPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Support Email
            </label>
            <input
              type="email"
              value={setSupportEmail}
              onChange={(e) => setSetSupportEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
      </div>

      <ThemePicker
        theme={theme}
        onChange={onThemeChange}
        title="App & Website Theme Color"
        subtitle="Applies immediately across portals. Save settings below to set this as the company default."
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#111B2B]">
            Fare & Dispatch Rules
          </h3>
          <p className="text-xs text-[#64748B]">
            Controls two-way allowance, driver confirmation workflow, and live tracking updates
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Two-Way Driver Allowance (₹)
            </label>
            <input
              type="number"
              min={0}
              value={setTwoWayAllowance}
              onChange={(e) => setSetTwoWayAllowance(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Default Extra KM Charge (₹/km)
            </label>
            <input
              type="number"
              min={1}
              value={setExtraKm}
              onChange={(e) => setSetExtraKm(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Default Extra Hour Charge (₹/hr)
            </label>
            <input
              type="number"
              min={10}
              value={setExtraHour}
              onChange={(e) => setSetExtraHour(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Platform Commission (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={setCommission}
              onChange={(e) => setSetCommission(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Company Office Address (for Vehicle Inspection Drop-ins)
            </label>
            <input
              type="text"
              value={setOfficeAddress}
              onChange={(e) => setSetOfficeAddress(e.target.value)}
              placeholder="Head Office address for owner vehicle verification"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-semibold text-[#475569] block mb-1">
              Change Super Admin Password (Optional)
            </label>
            <input
              type="password"
              value={setAdminPassword}
              onChange={(e) => setSetAdminPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span className="font-medium text-[#111B2B]">
              Default dispatch to Driver&apos;s Waiting Queue (require driver confirm/cancel)
            </span>
            <input
              type="checkbox"
              checked={setRequireDriverAccept}
              onChange={(e) => setSetRequireDriverAccept(e.target.checked)}
              className="w-4 h-4 accent-[var(--tg-accent)]"
            />
          </label>
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span className="font-medium text-[#111B2B]">
              Auto-advance active On Trip GPS progress in demo
            </span>
            <input
              type="checkbox"
              checked={setLiveSim}
              onChange={(e) => setSetLiveSim(e.target.checked)}
              className="w-4 h-4 accent-[var(--tg-accent)]"
            />
          </label>
        </div>

        <PWAInstallButton variant="card" />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onResetDemo}
            className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:text-[#DC2626] hover:border-red-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="submit"
            disabled={busy}
            className="h-10 px-5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{busy ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>
    </form>
  );

  const renderLiveVehicleLookup = () => (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-[#111B2B]">
            Live Vehicle Number / ID Lookup
          </h3>
          <p className="text-xs text-[#64748B]">
            Enter a vehicle number or ID (e.g. TG-V02 or TN 67 AB 1234) to check route, year & live status
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {vehicles.slice(0, 4).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setLookupQuery(v.id)}
              className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111B2B] cursor-pointer"
            >
              {v.id}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={lookupQuery}
          onChange={(e) => setLookupQuery(e.target.value)}
          placeholder="Search by Vehicle ID (TG-V02) or Reg No (TN 67 AB 1234)..."
          className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#111B2B] focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
        />
        {lookupQuery && (
          <button
            type="button"
            onClick={() => setLookupQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {lookupQuery.trim() !== '' && (
        <div className="space-y-2 pt-1">
          {lookupResults.length === 0 ? (
            <p className="text-xs text-[#64748B] py-2">
              No registered vehicle matching &ldquo;{lookupQuery}&rdquo;.
            </p>
          ) : (
            lookupResults.map(({vehicle, activeTrip, driver}) => (
              <div
                key={vehicle.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    className="w-16 h-12 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                        {vehicle.id}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#111B2B]">
                        {vehicle.registrationNumber}
                      </span>
                      <span className="text-xs text-[#64748B]">·</span>
                      <span className="text-xs font-semibold text-[#111B2B]">
                        {vehicle.name} ({vehicle.year})
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#14845A]" />
                      <span>
                        Route: <strong>{activeTrip ? `${activeTrip.from} → ${activeTrip.to}` : vehicle.currentRoute}</strong>
                        {' · '}
                        {activeTrip ? activeTrip.currentLocation : vehicle.lastLocationText}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                      vehicle.status === 'On Trip'
                        ? 'bg-emerald-50 text-[#14845A]'
                        : vehicle.status === 'Assigned'
                          ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                          : 'bg-slate-200/70 text-[#475569]'
                    }`}
                  >
                    {vehicle.status}
                  </span>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    Driver: {activeTrip?.driverName || driver?.name || 'Unassigned'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderMobileFrame = () => (
    <MobileStandFrame deviceLabel="Super App">
      <div className="flex flex-col flex-1 min-h-0">
      <div className="bg-white px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#64748B]">Super App Mobile</p>
          <h2 className="font-display text-base font-bold text-[#111B2B]">
            {settings.companyName} Control
          </h2>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="text-xs font-semibold text-[#DC2626] cursor-pointer"
        >
          Sign Out
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {section === 'Overview' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[11px] text-[#64748B]">Total Bookings</p>
                <p className="font-mono text-2xl font-bold text-[#111B2B] tabular-nums mt-1">
                  {stats.total}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[11px] text-[#64748B]">Drivers Assigned</p>
                <p className="font-mono text-2xl font-bold text-[var(--tg-accent)] tabular-nums mt-1">
                  {stats.assigned}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[11px] text-[#64748B]">Live On Trip</p>
                <p className="font-mono text-2xl font-bold text-[#14845A] tabular-nums mt-1">
                  {stats.onTrip}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[11px] text-[#64748B]">Completed</p>
                <p className="font-mono text-2xl font-bold text-[#111B2B] tabular-nums mt-1">
                  {stats.completed}
                </p>
              </div>
            </div>

            {renderLiveVehicleLookup()}

            <LiveRouteMap
              fleetMode
              vehicles={vehicles}
              drivers={drivers}
              bookings={bookings}
              selectedVehicleId={selectedVehicleId}
              onSelectVehicle={setSelectedVehicleId}
              heightClass="h-56"
            />
          </>
        )}

        {section === 'Bookings' && (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#111B2B]">
                    {b.id}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusBadge(b.status)}`}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#111B2B]">
                  {b.from} → {b.to}
                </p>
                <p className="text-xs text-[#64748B]">
                  {b.customerName} · {b.vehicleName} · {formatMoney(b.estimatedAmount)}
                </p>
                <p className="text-xs text-[#475569]">Driver: {b.driverName}</p>
                {b.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => setAssignBooking(b)}
                    className="w-full h-10 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold cursor-pointer"
                  >
                    Assign Free Driver
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {section === 'Fleet' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowAddVehicle(true)}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Vehicle</span>
            </button>
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3"
              >
                <img
                  src={v.imageUrl}
                  alt={v.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-14 rounded-xl object-cover bg-slate-100"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-[11px] font-bold text-[var(--tg-accent)]">
                    {v.id} · {v.registrationNumber}
                  </p>
                  <p className="text-sm font-bold text-[#111B2B] truncate">
                    {v.name} ({v.year})
                  </p>
                  <p className="text-xs text-[#64748B]">
                    ₹{v.pricePerKm}/km · {v.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'Drivers' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowAddDriver(true)}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register New Driver</span>
            </button>
            {drivers.map((d) => (
              <div
                key={d.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3"
              >
                {renderDriverAvatar(d, 'w-11 h-11')}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111B2B] truncate">{d.name}</p>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        d.availability === 'Free'
                          ? 'bg-emerald-50 text-[#14845A]'
                          : 'bg-amber-50 text-[#C77B19]'
                      }`}
                    >
                      {d.availability}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#64748B] truncate">
                    @{d.username} · DL: {d.licenseNumber}
                  </p>
                  <p className="text-xs text-[#475569] tabular-nums">
                    Wallet: {formatMoney(d.walletBalance)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'Customers' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowAddCustomer(true)}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add New Customer</span>
            </button>
            {customers.map((c) => {
              const tripCount = bookings.filter((b) => b.customerId === c.id).length;
              return (
                <div
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111B2B] truncate">{c.name}</p>
                    <span className="font-mono text-[11px] font-semibold text-[var(--tg-accent)]">
                      {tripCount} trips
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] font-mono">{c.phone}</p>
                  {c.email && <p className="text-[11px] text-[#64748B] truncate">{c.email}</p>}
                  {c.defaultPickup && (
                    <p className="text-[11px] text-[#64748B] truncate">
                      Pickup: {c.defaultPickup}
                    </p>
                  )}
                  {c.syncPending && (
                    <p className="text-[10px] font-semibold text-[#C77B19]">
                      Saved offline — pending sync
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {section === 'OwnerFleet' && (
          <AdminOwnerFleetPanel
            ownerRequests={ownerRequests}
            ownerPayouts={ownerPayouts}
            bookings={bookings}
            officeAddressDefault={settings.officeAddress || 'Head Office, Sivakasi'}
            onRefresh={onRefresh}
            onToast={showToast}
          />
        )}

        {section === 'Finance' && (
          <AdminFinancePanel
            bookings={bookings}
            rentalPackages={rentalPackages}
            coupons={coupons}
            notifications={notifications}
            settings={settings}
            onRefresh={onRefresh}
            onToast={showToast}
          />
        )}

        {section === 'Settings' && renderSettingsForm()}
      </div>

      <nav className="bg-white/95 backdrop-blur-md border-t border-slate-200/80 flex items-center overflow-x-auto h-16 shrink-0 px-1">
        {(
          [
            {id: 'Overview', icon: LayoutGrid, label: 'Home'},
            {id: 'Bookings', icon: ReceiptText, label: 'Trips'},
            {id: 'Fleet', icon: CarFront, label: 'Fleet'},
            {id: 'OwnerFleet', icon: Handshake, label: 'Owners'},
            {id: 'Drivers', icon: Users, label: 'Drivers'},
            {id: 'Customers', icon: UserCheck, label: 'Users'},
            {id: 'Finance', icon: TrendingUp, label: 'Finance'},
            {id: 'Settings', icon: Settings, label: 'Setup'},
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`relative min-w-[54px] flex-1 h-full flex flex-col items-center justify-center gap-1 cursor-pointer shrink-0 ${
                active ? 'text-[var(--tg-accent)]' : 'text-[#64748B]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-7 h-0.5 rounded-b-full bg-[var(--tg-accent)]"
                />
              )}
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
      </div>
    </MobileStandFrame>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[var(--tg-primary)] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Compact Platform Mode Switcher above device stand */}
      <div className="px-1 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center p-1 bg-white/90 border border-slate-200/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => setViewMode('web')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'web'
                  ? 'bg-[var(--tg-primary)] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Admin Website</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mobile')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'mobile'
                  ? 'bg-[var(--tg-primary)] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Super App</span>
            </button>
          </div>
          <span className="hidden md:inline text-xs text-[#64748B]">
            Operations &amp; Fleet Command
          </span>
        </div>

        <span className="text-[11px] font-medium text-[#64748B] hidden sm:inline">
          {viewMode === 'web' ? 'Desktop Preview' : 'Mobile Preview'}
        </span>
      </div>

      {viewMode === 'mobile' ? (
        renderMobileFrame()
      ) : (
        <MonitorStandFrame
          brandLabel={`${settings.companyName} Operations`}
          pageUrl={`https://admin.${settings.companyName.toLowerCase().replace(/\s+/g, '')}.app/${section.toLowerCase()}`}
        >
          <div className="space-y-5 min-h-full flex flex-col justify-between">
            <div className="space-y-5">
              {/* Website 3-Zone Top Header Navigation Bar */}
              <header className="bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] rounded-xl px-4 sm:px-5 h-14 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setSection('Overview')}
                  className="font-display text-sm font-extrabold tracking-tight text-[var(--tg-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.companyName} Admin
                </button>

                <nav className="flex items-center gap-3.5 sm:gap-4 overflow-x-auto">
                  {(
                    [
                      {id: 'Overview', label: 'Overview'},
                      {id: 'Bookings', label: `Bookings (${stats.pending})`},
                      {id: 'Fleet', label: `Fleet (${vehicles.length})`},
                      {
                        id: 'OwnerFleet',
                        label: `Owner Fleet${pendingOwnerRequestsCount > 0 ? ` (${pendingOwnerRequestsCount})` : ''}`,
                      },
                      {id: 'Drivers', label: `Drivers (${drivers.length})`},
                      {id: 'Customers', label: `Customers (${customers.length})`},
                      {id: 'Finance', label: 'Finance'},
                      {id: 'Settings', label: 'Settings'},
                    ] as const
                  ).map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                          active
                            ? 'border-[var(--tg-accent)] text-[var(--tg-accent)]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="h-8 px-2.5 text-xs font-semibold text-[#64748B] hover:text-[#DC2626] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign Out
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      section === 'Customers'
                        ? setShowAddCustomer(true)
                        : section === 'Fleet'
                          ? setShowAddVehicle(true)
                          : setShowAddDriver(true)
                    }
                    className="h-8 px-3.5 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    {section === 'Customers'
                      ? '+ Add Customer'
                      : section === 'Fleet'
                        ? '+ Add Vehicle'
                        : '+ Register Driver'}
                  </button>
                </div>
              </header>

              <main className="space-y-5 min-w-0">
                {section === 'Overview' && (
                  <>
                    {activeSosAlerts.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center gap-2 text-[#DC2626] font-display text-sm font-bold">
                          <ShieldAlert className="w-5 h-5 shrink-0" />
                          <span>Active SOS Emergency Alerts ({activeSosAlerts.length})</span>
                        </div>
                        <div className="space-y-2">
                          {activeSosAlerts.map((alert) => (
                            <div
                              key={alert.id}
                              className="bg-white border border-red-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-[#111B2B]">
                                  {alert.customerName} ({alert.customerPhone}) · {alert.location}
                                </p>
                                <p className="text-[#475569]">{alert.message}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <a
                                  href={`tel:${alert.customerPhone}`}
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#111B2B] font-semibold"
                                >
                                  Call
                                </a>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleResolveSos(alert.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-semibold cursor-pointer"
                                >
                                  Resolve
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Website Editorial Hero + Live KPI Strip */}
                    <section className="rounded-2xl tg-hero-sheen text-white p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-center shadow-[0_14px_38px_-18px_rgba(15,23,42,0.4)]">
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-white/75">
                          {settings.companyName} · Central Fleet &amp; Dispatch
                        </p>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance leading-[1.12]">
                          Live operations, driver dispatch, and owner fleet control.
                        </h1>
                        <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-xl">
                          Assign free drivers to waiting requests, track registered vehicles across South India corridors, review owner rentals, and manage fares.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => setSection('Bookings')}
                            className="px-4 py-2 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                          >
                            Manage Bookings ({stats.pending})
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddCustomer(true)}
                            className="px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            + Add Customer
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddVehicle(true)}
                            className="px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            + Add Vehicle
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white/[0.08] backdrop-blur-xs border border-white/[0.12] rounded-xl p-3.5">
                          <p className="text-[11px] text-white/70">Total Bookings</p>
                          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
                            {stats.total}
                          </p>
                          <p className="text-[11px] text-amber-300 mt-0.5">
                            {stats.pending} waiting dispatch
                          </p>
                        </div>
                        <div className="bg-white/[0.08] backdrop-blur-xs border border-white/[0.12] rounded-xl p-3.5">
                          <p className="text-[11px] text-white/70">Drivers Assigned</p>
                          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
                            {stats.assigned}
                          </p>
                          <p className="text-[11px] text-emerald-300 mt-0.5">
                            {stats.freeDrivers} free right now
                          </p>
                        </div>
                        <div className="bg-white/[0.08] backdrop-blur-xs border border-white/[0.12] rounded-xl p-3.5">
                          <p className="text-[11px] text-slate-300">Live On Trip</p>
                          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
                            {stats.onTrip}
                          </p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            Active GPS tracking
                          </p>
                        </div>
                        <div className="bg-white/10 border border-white/15 rounded-xl p-3.5">
                          <p className="text-[11px] text-slate-300">Completed Trips</p>
                          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
                            {stats.completed}
                          </p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            {customers.length} customers served
                          </p>
                        </div>
                      </div>
                    </section>

                    <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-5 items-start">
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-base font-bold text-[#111B2B]">
                            Live Fleet Operations Map
                          </h3>
                          <span className="font-mono text-xs text-[#14845A] font-semibold">
                            {stats.onTrip} Active
                          </span>
                        </div>
                        <LiveRouteMap
                          fleetMode
                          vehicles={vehicles}
                          drivers={drivers}
                          bookings={bookings}
                          selectedVehicleId={selectedVehicleId}
                          onSelectVehicle={setSelectedVehicleId}
                          heightClass="h-80"
                        />
                      </div>

                      <div className="space-y-4">
                        {renderLiveVehicleLookup()}

                        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-base font-bold text-[#111B2B]">
                              Recent Dispatch Queue
                            </h3>
                            <button
                              type="button"
                              onClick={() => setSection('Bookings')}
                              className="text-xs font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                            >
                              Open Bookings Page →
                            </button>
                          </div>
                          <div className="space-y-2">
                            {bookings.slice(0, 3).map((b) => (
                              <div
                                key={b.id}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-[#111B2B]">
                                      {b.id}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${statusBadge(b.status)}`}
                                    >
                                      {b.status}
                                    </span>
                                  </div>
                                  <p className="text-xs font-semibold text-[#111B2B] truncate mt-1">
                                    {b.from} → {b.to} ({b.vehicleId})
                                  </p>
                                  <p className="text-[11px] text-[#64748B] truncate">
                                    {b.customerName} · Driver: {b.driverName}
                                  </p>
                                </div>
                                {b.status === 'Pending' ? (
                                  <button
                                    type="button"
                                    onClick={() => setAssignBooking(b)}
                                    className="px-3 py-1.5 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold shrink-0 cursor-pointer"
                                  >
                                    Assign
                                  </button>
                                ) : (
                                  <span className="font-mono text-xs font-bold text-[#111B2B] tabular-nums shrink-0">
                                    {formatMoney(b.estimatedAmount)}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

            {section === 'Bookings' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-[#111B2B]">
                    Booking Requests & Dispatch
                  </h3>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                    {['All', 'Pending', 'Waiting Driver', 'Confirmed', 'On Trip', 'Completed'].map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setBookingFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            bookingFilter === st
                              ? 'bg-white text-[#111B2B] shadow-xs'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {st}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B]">
                        <th className="py-2.5 pr-3 font-semibold">ID</th>
                        <th className="py-2.5 pr-3 font-semibold">Customer & Route</th>
                        <th className="py-2.5 pr-3 font-semibold">Schedule</th>
                        <th className="py-2.5 pr-3 font-semibold">Vehicle</th>
                        <th className="py-2.5 pr-3 font-semibold">Driver / OTP</th>
                        <th className="py-2.5 pr-3 font-semibold">Status</th>
                        <th className="py-2.5 text-right font-semibold">Fare / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/60">
                          <td className="py-3 pr-3 font-mono font-bold text-[#111B2B] align-top">
                            {b.id}
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <p className="font-semibold text-[#111B2B]">
                              {b.from} → {b.to}
                            </p>
                            <p className="text-[#64748B]">
                              {b.customerName} · {b.passengers} guests · {b.bookingCategory || b.tripType} ({b.billableKm} km)
                              {b.rentalPackageLabel ? ` · ${b.rentalPackageLabel}` : ''}
                            </p>
                            {b.specialPersons.length > 0 && (
                              <p className="text-[11px] text-[var(--tg-accent)] mt-0.5">
                                Special: {b.specialPersons.join(', ')}
                              </p>
                            )}
                            {b.couponCode && (
                              <p className="text-[11px] text-[#14845A] mt-0.5">
                                Coupon: {b.couponCode} (−{formatMoney(b.discountAmount || 0)})
                              </p>
                            )}
                            {b.cancelReason && (
                              <p className="text-[11px] text-[#DC2626] mt-0.5">
                                Cancelled ({b.cancelledBy || 'User'}): {b.cancelReason}
                              </p>
                            )}
                            {b.reassignNote && (
                              <p className="text-[11px] text-[#DC2626] mt-0.5">
                                Note: {b.reassignNote}
                              </p>
                            )}
                            {b.rating && (
                              <p className="text-[11px] text-amber-700 inline-flex items-center gap-1 mt-0.5">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                {b.rating}★ {b.reviewComment ? `· ${b.reviewComment}` : ''}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pr-3 align-top tabular-nums">
                            <p className="font-medium text-[#111B2B]">{b.date}</p>
                            <p className="text-[#64748B]">
                              {b.pickupTime} – {b.endPickupTime}
                            </p>
                            {b.isAdvanceBooking && (
                              <span className="inline-block mt-0.5 text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                Advance
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <p className="font-medium text-[#111B2B]">{b.vehicleName}</p>
                            <p className="font-mono text-[11px] text-[#64748B]">
                              {b.vehicleId} · {b.vehicleNumber}
                            </p>
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <p className="font-medium text-[#111B2B]">{b.driverName}</p>
                            {b.otp && (
                              <p className="font-mono text-[11px] text-[var(--tg-accent)]">
                                OTP: {b.otp}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pr-3 align-top space-y-1">
                            <span
                              className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${statusBadge(b.status)}`}
                            >
                              {b.status}
                            </span>
                            <p className="text-[10px] font-semibold text-[#64748B]">
                              {b.paymentMethod || 'Cash'} ·{' '}
                              <span
                                className={
                                  b.paymentStatus === 'Paid'
                                    ? 'text-[#14845A]'
                                    : 'text-[#C77B19]'
                                }
                              >
                                {b.paymentStatus || 'Pending'}
                              </span>
                            </p>
                          </td>
                          <td className="py-3 text-right align-top space-y-1.5">
                            <p className="font-mono font-bold text-[#111B2B] tabular-nums">
                              {formatMoney(b.estimatedAmount)}
                            </p>
                            <div className="flex flex-col items-end gap-1">
                              {b.status === 'Pending' && (
                                <button
                                  type="button"
                                  onClick={() => setAssignBooking(b)}
                                  className="px-2.5 py-1 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Assign Driver
                                </button>
                              )}
                              {b.paymentStatus !== 'Paid' && b.status !== 'Cancelled' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleMarkPaymentPaid(b)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#14845A] text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Mark Paid
                                </button>
                              )}
                              {(b.status === 'Pending' ||
                                b.status === 'Waiting Driver' ||
                                b.status === 'Confirmed') && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleAdminCancelBooking(b)}
                                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-[#DC2626] text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {section === 'Fleet' && (
              <div className="space-y-4">
                {renderLiveVehicleLookup()}

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#111B2B]">
                        Registered Company Fleet ({vehicles.length})
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Every vehicle has a dedicated ID, registration number, photo, model year, and km rate
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddVehicle(true)}
                      className="h-9 px-3.5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Register Vehicle</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {vehicles.map((v) => (
                      <div
                        key={v.id}
                        className="border border-slate-200 rounded-2xl overflow-hidden flex flex-col bg-white"
                      >
                        <div className="h-36 bg-slate-100 overflow-hidden">
                          <img
                            src={v.imageUrl}
                            alt={v.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-bold text-[var(--tg-accent)]">
                                {v.id}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                  v.status === 'On Trip'
                                    ? 'bg-emerald-50 text-[#14845A]'
                                    : v.status === 'Assigned'
                                      ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                                      : 'bg-slate-100 text-[#475569]'
                                }`}
                              >
                                {v.status}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-[#111B2B] truncate mt-1">
                              {v.name} ({v.year})
                            </h4>
                            <p className="font-mono text-[11px] text-[#64748B]">
                              {v.registrationNumber}
                            </p>
                            <p className="text-xs text-[#64748B] mt-1">
                              {v.type} · {v.seats} seats · ₹{v.pricePerKm}/km
                            </p>
                          </div>
                          <p className="text-[11px] text-[#475569] pt-2 border-t border-slate-100 truncate">
                            {v.currentRoute}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === 'Drivers' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#111B2B]">
                      Drivers, KYC & Wallet Payroll ({drivers.length})
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Check driver availability before assigning trips · Photo, license, Aadhaar, PAN & bank details
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddDriver(true)}
                    className="h-9 px-3.5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Register Driver</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B]">
                        <th className="py-2.5 pr-3 font-semibold">Driver & Login</th>
                        <th className="py-2.5 pr-3 font-semibold">Documents (DL / Aadhaar / PAN)</th>
                        <th className="py-2.5 pr-3 font-semibold">Bank Account</th>
                        <th className="py-2.5 pr-3 font-semibold">Availability</th>
                        <th className="py-2.5 text-right font-semibold">Trip Pay / Wallet</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drivers.map((d) => (
                        <tr key={d.id}>
                          <td className="py-3 pr-3 align-top">
                            <div className="flex items-center gap-2.5">
                              {renderDriverAvatar(d, 'w-10 h-10')}
                              <div>
                                <p className="font-bold text-[#111B2B]">{d.name}</p>
                                <p className="text-[#64748B]">{d.phone}</p>
                                <p className="font-mono text-[11px] text-[var(--tg-accent)] mt-0.5">
                                  User: @{d.username} · {d.assignedVehicleId}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top font-mono text-[11px] space-y-0.5">
                            <p className="text-[#111B2B]">DL: {d.licenseNumber}</p>
                            <p className="text-[#475569]">Aadhaar: {d.aadhaarNumber}</p>
                            <p className="text-[#64748B]">
                              PAN: {d.panNumber || 'Optional (Not given)'}
                            </p>
                          </td>
                          <td className="py-3 pr-3 align-top text-[11px]">
                            <p className="font-semibold text-[#111B2B]">{d.bankName}</p>
                            <p className="font-mono text-[#64748B]">
                              A/C: {d.bankAccountNumber}
                            </p>
                            <p className="font-mono text-[#64748B]">IFSC: {d.bankIfsc}</p>
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <span
                              className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded ${
                                d.availability === 'Free'
                                  ? 'bg-emerald-50 text-[#14845A]'
                                  : d.availability === 'On Trip'
                                    ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                                    : 'bg-amber-50 text-[#C77B19]'
                              }`}
                            >
                              {d.availability}
                            </span>
                            <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                              {d.tripsCompleted} trips done
                            </p>
                          </td>
                          <td className="py-3 text-right align-top font-mono tabular-nums">
                            <p className="font-bold text-[#14845A] flex items-center justify-end gap-1">
                              <Wallet className="w-3.5 h-3.5" />
                              <span>{formatMoney(d.walletBalance)}</span>
                            </p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">
                              Pay: {formatMoney(d.perTripSalary)} + {formatMoney(d.completionBonus)}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {section === 'Customers' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#111B2B]">
                      Registered Customers ({customers.length})
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Customer accounts usable on both Customer Website and Customer Mobile App
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddCustomer(true)}
                    className="h-9 px-3.5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add Customer</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B]">
                        <th className="py-2.5 pr-3 font-semibold">Customer</th>
                        <th className="py-2.5 pr-3 font-semibold">Contact</th>
                        <th className="py-2.5 pr-3 font-semibold">Default Pickup</th>
                        <th className="py-2.5 pr-3 font-semibold">Emergency Contact</th>
                        <th className="py-2.5 text-right font-semibold">Trips</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customers.map((c) => {
                        const tripCount = bookings.filter((b) => b.customerId === c.id).length;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/60">
                            <td className="py-3 pr-3 align-top">
                              <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] flex items-center justify-center font-display font-bold text-xs shrink-0">
                                  {c.name.charAt(0)}
                                </div>
                                <div>
                                  <p className="font-bold text-[#111B2B]">{c.name}</p>
                                  <p className="font-mono text-[11px] text-[#64748B]">{c.id}</p>
                                  {c.syncPending && (
                                    <span className="text-[10px] font-semibold text-[#C77B19]">
                                      Pending Sync
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3 align-top">
                              <p className="font-mono text-[#111B2B] flex items-center gap-1.5">
                                <Phone className="w-3 h-3 text-[#64748B]" />
                                <span>{c.phone}</span>
                              </p>
                              {c.email && (
                                <p className="text-[11px] text-[#64748B] flex items-center gap-1.5 mt-0.5">
                                  <Mail className="w-3 h-3 text-[#64748B]" />
                                  <span>{c.email}</span>
                                </p>
                              )}
                            </td>
                            <td className="py-3 pr-3 align-top text-[#475569]">
                              {c.defaultPickup || '—'}
                            </td>
                            <td className="py-3 pr-3 align-top text-[#475569]">
                              {c.emergencyContactName ? (
                                <>
                                  <p className="font-medium text-[#111B2B]">
                                    {c.emergencyContactName}
                                  </p>
                                  <p className="font-mono text-[11px] text-[#64748B]">
                                    {c.emergencyContactPhone}
                                  </p>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-3 text-right align-top font-mono font-bold text-[var(--tg-accent)] tabular-nums">
                              {tripCount}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

                {section === 'OwnerFleet' && (
                  <AdminOwnerFleetPanel
                    ownerRequests={ownerRequests}
                    ownerPayouts={ownerPayouts}
                    bookings={bookings}
                    officeAddressDefault={settings.officeAddress || 'Head Office, Sivakasi'}
                    onRefresh={onRefresh}
                    onToast={showToast}
                  />
                )}

                {section === 'Finance' && (
                  <AdminFinancePanel
                    bookings={bookings}
                    rentalPackages={rentalPackages}
                    coupons={coupons}
                    notifications={notifications}
                    settings={settings}
                    onRefresh={onRefresh}
                    onToast={showToast}
                  />
                )}

                {section === 'Settings' && renderSettingsForm()}
              </main>
            </div>

            <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
              <span>{settings.companyName} · Super Admin Web Portal</span>
              <div className="flex items-center gap-4">
                <span>Helpline: {settings.supportPhone}</span>
                <span>{settings.supportEmail}</span>
              </div>
            </footer>
          </div>
        </MonitorStandFrame>
      )}

      {/* Assign Free Driver Modal */}
      {assignBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                  Assign Driver · {assignBooking.id}
                </p>
                <h3 className="font-display text-lg font-bold text-[#111B2B]">
                  {assignBooking.from} → {assignBooking.to}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Check who is Free right now. Assigning immediately generates the customer OTP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignBooking(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={assignRequireAccept}
                onChange={(e) => setAssignRequireAccept(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span className="text-[#111B2B] font-medium">
                Send to Driver&apos;s Waiting Queue (driver can confirm or cancel if delayed)
              </span>
            </label>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {drivers.map((d) => {
                const isFree = d.availability === 'Free';
                return (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      {renderDriverAvatar(d, 'w-10 h-10')}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#111B2B]">{d.name}</p>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              isFree
                                ? 'bg-emerald-50 text-[#14845A]'
                                : 'bg-amber-50 text-[#C77B19]'
                            }`}
                          >
                            {d.availability}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {d.phone} · Vehicle {d.assignedVehicleId} · {d.tripsCompleted} trips
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAssignDriver(d.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 ${
                        isFree
                          ? 'bg-[#14845A] hover:bg-[#0F6E4A] text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-[#111B2B]'
                      }`}
                    >
                      {isFree ? 'Assign Free Driver' : 'Assign Anyway'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Register Vehicle Modal (with Photo Upload) */}
      {showAddVehicle && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRegisterVehicle}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-3.5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#111B2B]">
                Register Company Vehicle
              </h3>
              <button
                type="button"
                onClick={() => setShowAddVehicle(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Vehicle Photo Upload */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3.5">
              <div className="w-24 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {vPhotoUrl ? (
                  <img
                    src={vPhotoUrl}
                    alt="Vehicle preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[#111B2B]">Vehicle Photo</p>
                <p className="text-[11px] text-[#64748B]">
                  Upload a real photo of the vehicle (or keep default class image)
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <label className="px-3 py-1.5 rounded-lg bg-[var(--tg-accent)] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{vPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleVehiclePhotoChange}
                      className="hidden"
                    />
                  </label>
                  {vPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setVPhotoUrl('')}
                      className="text-[11px] font-semibold text-[#DC2626] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Vehicle ID (optional)
                </label>
                <input
                  type="text"
                  value={vId}
                  onChange={(e) => setVId(e.target.value)}
                  placeholder="e.g. TG-V05"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={vReg}
                  onChange={(e) => setVReg(e.target.value)}
                  placeholder="TN 67 XY 5544"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Vehicle Model Name *
                </label>
                <input
                  type="text"
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="Ertiga ZXi / Innova Hycross"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Vehicle Type
                </label>
                <select
                  value={vType}
                  onChange={(e) => setVType(e.target.value as Vehicle['type'])}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV / MUV">SUV / MUV</option>
                  <option value="Traveller Van">Traveller Van</option>
                  <option value="Executive Van">Executive Van</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">Year</label>
                <input
                  type="number"
                  value={vYear}
                  onChange={(e) => setVYear(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">Seats</label>
                <input
                  type="number"
                  value={vSeats}
                  onChange={(e) => setVSeats(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">₹ / km</label>
                <input
                  type="number"
                  value={vRate}
                  onChange={(e) => setVRate(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">Base ₹</label>
                <input
                  type="number"
                  value={vBase}
                  onChange={(e) => setVBase(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Fuel Type
                </label>
                <select
                  value={vFuel}
                  onChange={(e) => setVFuel(e.target.value as Vehicle['fuelType'])}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Diesel">Diesel</option>
                  <option value="Petrol">Petrol</option>
                  <option value="CNG">CNG</option>
                  <option value="EV">EV</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Luggage Capacity
                </label>
                <input
                  type="text"
                  value={vLuggage}
                  onChange={(e) => setVLuggage(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#475569] block mb-1">
                Vehicle Description
              </label>
              <textarea
                rows={2}
                value={vDesc}
                onChange={(e) => setVDesc(e.target.value)}
                placeholder="Comfort features, legroom, highway suitability..."
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#DC2626]">{errorMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold cursor-pointer"
            >
              Save & List Vehicle in Customer App
            </button>
          </form>
        </div>
      )}

      {/* Register Driver Modal (with Driver Photo Upload) */}
      {showAddDriver && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRegisterDriver}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111B2B]">
                  Register Driver & Create Login
                </h3>
                <p className="text-xs text-[#64748B]">
                  Driver uses the username & password you create here to sign into the Driver App
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDriver(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Driver Photo Upload */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {dPhotoUrl ? (
                  <img
                    src={dPhotoUrl}
                    alt="Driver preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[#111B2B]">Driver Profile Photo</p>
                <p className="text-[11px] text-[#64748B]">
                  Shown to customers and Super Admin during trips
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <label className="px-3 py-1.5 rounded-lg bg-[var(--tg-accent)] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{dPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDriverPhotoChange}
                      className="hidden"
                    />
                  </label>
                  {dPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setDPhotoUrl('')}
                      className="text-[11px] font-semibold text-[#DC2626] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Driver Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={dName}
                  onChange={(e) => setDName(e.target.value)}
                  placeholder="e.g. Karthikeyan S"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={dPhone}
                  onChange={(e) => setDPhone(e.target.value)}
                  placeholder="+91 98421 00000"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[var(--tg-accent-soft)] p-3 rounded-xl border border-[var(--tg-accent-soft-border)]">
              <div>
                <label className="text-xs font-semibold text-[var(--tg-accent)] block mb-1">
                  Driver Username *
                </label>
                <input
                  type="text"
                  required
                  value={dUsername}
                  onChange={(e) => setDUsername(e.target.value)}
                  placeholder="karthik"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--tg-accent)] block mb-1">
                  Driver Password *
                </label>
                <input
                  type="text"
                  required
                  value={dPassword}
                  onChange={(e) => setDPassword(e.target.value)}
                  placeholder="1234"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Driving License *
                </label>
                <input
                  type="text"
                  required
                  value={dLicense}
                  onChange={(e) => setDLicense(e.target.value)}
                  placeholder="TN67 20210001234"
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Aadhaar Number *
                </label>
                <input
                  type="text"
                  required
                  value={dAadhaar}
                  onChange={(e) => setDAadhaar(e.target.value)}
                  placeholder="1234 5678 9012"
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  PAN (Optional)
                </label>
                <input
                  type="text"
                  value={dPan}
                  onChange={(e) => setDPan(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Bank Account *
                </label>
                <input
                  type="text"
                  required
                  value={dBankAcc}
                  onChange={(e) => setDBankAcc(e.target.value)}
                  placeholder="Account number"
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  IFSC Code
                </label>
                <input
                  type="text"
                  value={dBankIfsc}
                  onChange={(e) => setDBankIfsc(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={dBankName}
                  onChange={(e) => setDBankName(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Assigned Vehicle
                </label>
                <select
                  value={dVehicleId}
                  onChange={(e) => setDVehicleId(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id} · {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Per-Trip Salary ₹
                </label>
                <input
                  type="number"
                  value={dSalary}
                  onChange={(e) => setDSalary(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Completion Bonus ₹
                </label>
                <input
                  type="number"
                  value={dBonus}
                  onChange={(e) => setDBonus(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs text-[#DC2626]">{errorMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-[var(--tg-primary)] text-white text-xs font-semibold cursor-pointer"
            >
              Register Driver & Activate Credentials
            </button>
          </form>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRegisterCustomer}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111B2B]">
                  Add New Customer
                </h3>
                <p className="text-xs text-[#64748B]">
                  Customer can sign in across both Customer Website and Mobile App
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomer(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="e.g. Meenakshi Sundaram"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="+91 98421 55500"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="customer@email.com"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Login Password
                </label>
                <input
                  type="text"
                  value={cPassword}
                  onChange={(e) => setCPassword(e.target.value)}
                  placeholder="demo123"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#475569] block mb-1">
                Default Pickup City / Area
              </label>
              <input
                type="text"
                value={cDefaultPickup}
                onChange={(e) => setCDefaultPickup(e.target.value)}
                placeholder="e.g. Madurai Anna Nagar"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Emergency Contact Name
                </label>
                <input
                  type="text"
                  value={cEmergencyName}
                  onChange={(e) => setCEmergencyName(e.target.value)}
                  placeholder="Family member"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#475569] block mb-1">
                  Emergency Phone
                </label>
                <input
                  type="tel"
                  value={cEmergencyPhone}
                  onChange={(e) => setCEmergencyPhone(e.target.value)}
                  placeholder="+91 98421 66600"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs text-[#DC2626]">{errorMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Customer Account'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
