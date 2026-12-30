import React, {useEffect, useMemo, useState} from 'react';
import {
  Home,
  ReceiptText,
  Navigation,
  UserCircle2,
  Settings,
  MapPin,
  Calendar,
  Clock,
  Users,
  Car,
  Share2,
  CheckCircle2,
  Info,
  X,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Save,
  Globe,
  Smartphone,
  PhoneCall,
  AlertTriangle,
  Star,
  Tag,
  Camera,
  FileText,
  Plane,
  CreditCard,
  Banknote,
  Building2,
  Menu,
  Pencil,
} from 'lucide-react';
import {AppLogo} from './AppLogo';
import {SideDrawer, type DrawerMenuItem} from './SideDrawer';
import type {
  AppNotification,
  Booking,
  BookingCategory,
  CompanySettings,
  CouponOffer,
  CustomerUser,
  OwnerPayoutRecord,
  OwnerVehicleRequest,
  PaymentMethod,
  RentalPackage,
  Vehicle,
} from '../types';
import {PWAInstallButton} from './PWAInstallButton';
import {ThemePicker} from './ThemePicker';
import type {ActiveThemeConfig} from '../utils/theme';
import {runOrQueueMutation} from '../utils/offlineSync';
import {
  calculateRouteEstimate,
  calculateTripFare,
  compressImageFile,
  formatMoney,
  KNOWN_LOCATIONS,
} from '../utils/geo';
import {LiveRouteMap} from './LiveRouteMap';
import {MobileStandFrame, MonitorStandFrame} from './DeviceStands';

interface CustomerPortalProps {
  customer: CustomerUser;
  vehicles: Vehicle[];
  bookings: Booking[];
  notifications: AppNotification[];
  rentalPackages: RentalPackage[];
  coupons: CouponOffer[];
  ownerRequests: OwnerVehicleRequest[];
  ownerPayouts: OwnerPayoutRecord[];
  settings: CompanySettings;
  theme: ActiveThemeConfig;
  onThemeChange: (next: ActiveThemeConfig) => void;
  onRefresh: () => Promise<void>;
  onOpenSharePreview: (bookingId: string) => void;
  onSignOut: () => void;
}

type CustomerTab =
  | 'Home'
  | 'Fleet'
  | 'Book'
  | 'RentOut'
  | 'Bookings'
  | 'Track'
  | 'Settings'
  | 'Profile';

const SPECIAL_PERSON_OPTIONS = [
  'Senior Citizen',
  'Wheelchair Assist',
  'Child Seat',
  'Extra Luggage',
  'VIP / Medical',
];

const statusStyle = (status: Booking['status']) => {
  switch (status) {
    case 'Pending':
      return 'bg-amber-50 text-[#C77B19] border-amber-200/80';
    case 'Waiting Driver':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200/80';
    case 'Confirmed':
      return 'bg-blue-50 text-[#1D4ED8] border-blue-200/80';
    case 'On Trip':
      return 'bg-emerald-50 text-[#14845A] border-emerald-200/80';
    case 'Completed':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-red-50 text-[#DC2626] border-red-200';
  }
};

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  customer,
  vehicles,
  bookings,
  notifications,
  rentalPackages,
  coupons,
  ownerRequests,
  ownerPayouts,
  settings,
  theme,
  onThemeChange,
  onRefresh,
  onOpenSharePreview,
  onSignOut,
}) => {
  const [experienceMode, setExperienceMode] = useState<'website' | 'app'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'app' : 'website',
  );
  const [tab, setTab] = useState<CustomerTab>('Home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bookingCategory, setBookingCategory] = useState<BookingCategory>('Outstation');
  const [airportDirection, setAirportDirection] = useState<'Pickup' | 'Drop'>('Drop');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    rentalPackages[0]?.id || 'PKG-2H',
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Online');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');

  const [from, setFrom] = useState(customer.defaultPickup || 'Sivakasi');
  const [to, setTo] = useState('Madurai Airport');
  const [customDistance, setCustomDistance] = useState<string>('');
  const [resolvedRoute, setResolvedRoute] = useState<{
    distanceKm: number;
    etaMinutes: number;
    source: string;
    fromLat?: number;
    fromLng?: number;
    toLat?: number;
    toLng?: number;
  } | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const [date, setDate] = useState('2026-12-05');
  const [pickupTime, setPickupTime] = useState('09:00');
  const [endPickupTime, setEndPickupTime] = useState('17:30');
  const [passengers, setPassengers] = useState('4');
  const [tripType, setTripType] = useState<'One way' | 'Two way'>('One way');
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    vehicles[1]?.id || vehicles[0]?.id || '',
  );
  const [specialPersons, setSpecialPersons] = useState<string[]>([]);
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Cancel / Rating / SOS modals
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('Change in travel plans');
  const [rateTarget, setRateTarget] = useState<Booking | null>(null);
  const [rateStars, setRateStars] = useState(5);
  const [rateComment, setRateComment] = useState('');
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosMessage, setSosMessage] = useState('');
  const [sosBusy, setSosBusy] = useState(false);

  // Owner Vehicle Rental Request form state ('Rent Out')
  const [oName, setOName] = useState(customer.name);
  const [oPhone, setOPhone] = useState(customer.phone);
  const [oEmail, setOEmail] = useState(customer.email);
  const [oVehicleName, setOVehicleName] = useState('');
  const [oRegNo, setORegNo] = useState('');
  const [oType, setOType] = useState<Vehicle['type']>('Sedan');
  const [oYear, setOYear] = useState('2024');
  const [oSeats, setOSeats] = useState('4');
  const [oFuel, setOFuel] = useState<Vehicle['fuelType']>('Diesel');
  const [oCity, setOCity] = useState(customer.defaultPickup || 'Sivakasi');
  const [oRent, setORent] = useState('28000');
  const [oMessage, setOMessage] = useState('');
  const [oPhotoUrl, setOPhotoUrl] = useState('');
  const [oDocs, setODocs] = useState({
    rcBook: true,
    insurance: true,
    permit: true,
    fitnessCert: false,
    puc: true,
  });
  const [oSubmitting, setOSubmitting] = useState(false);

  // Customer Settings / Profile Edit state
  const [sName, setSName] = useState(customer.name);
  const [sPhone, setSPhone] = useState(customer.phone);
  const [sEmail, setSEmail] = useState(customer.email);
  const [sPhotoUrl, setSPhotoUrl] = useState(customer.photoUrl || '');
  const [sDefaultPickup, setSDefaultPickup] = useState(customer.defaultPickup || 'Sivakasi');
  const [sEmergencyName, setSEmergencyName] = useState(customer.emergencyContactName || '');
  const [sEmergencyPhone, setSEmergencyPhone] = useState(customer.emergencyContactPhone || '');
  const [sAutoShare, setSAutoShare] = useState(customer.autoShareLocation ?? true);
  const [sNewPassword, setSNewPassword] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    setSName(customer.name);
    setSPhone(customer.phone);
    setSEmail(customer.email);
    setSPhotoUrl(customer.photoUrl || '');
    setSDefaultPickup(customer.defaultPickup || 'Sivakasi');
    setSEmergencyName(customer.emergencyContactName || '');
    setSEmergencyPhone(customer.emergencyContactPhone || '');
    setSAutoShare(customer.autoShareLocation ?? true);
  }, [customer]);

  // Fetch accurate road distance from backend (/api/distance with OSRM + TN cities)
  useEffect(() => {
    const f = from.trim();
    const t = to.trim();
    if (f.length < 2 || t.length < 2) return;
    let cancelled = false;
    setCalcLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/distance?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`,
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setResolvedRoute(data);
        }
      } catch {
        // Local fallback handles offline case
      } finally {
        if (!cancelled) setCalcLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [from, to]);

  const localRouteEst = useMemo(() => calculateRouteEstimate(from, to), [from, to]);
  const oneWayRoadKm = resolvedRoute?.distanceKm ?? localRouteEst.distanceKm;
  const effectiveOneWayKm =
    customDistance.trim() !== '' && Number(customDistance) > 0
      ? Math.round(Number(customDistance))
      : oneWayRoadKm;

  const selectedVehicle =
    vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];

  const activeRentalPkg =
    rentalPackages.find((p) => p.id === selectedPackageId && p.active) ||
    rentalPackages.find((p) => p.active) ||
    rentalPackages[0];

  const activeCoupons = useMemo(
    () => coupons.filter((c) => c.active),
    [coupons],
  );

  const fare = useMemo(() => {
    if (!selectedVehicle) {
      return {
        billableKm: 0,
        distanceCharge: 0,
        driverAllowance: 0,
        subtotal: 0,
        discount: 0,
        totalFare: 0,
      };
    }
    let subtotal = 0;
    let billableKm = effectiveOneWayKm;
    let distanceCharge = 0;
    let driverAllowance = 0;

    if (bookingCategory === 'Rental Package' && activeRentalPkg) {
      billableKm = activeRentalPkg.kmLimit;
      subtotal =
        selectedVehicle.type === 'Sedan'
          ? activeRentalPkg.basePriceSedan
          : selectedVehicle.type === 'SUV / MUV'
            ? activeRentalPkg.basePriceSuv
            : activeRentalPkg.basePriceVan;
      distanceCharge = subtotal;
    } else {
      const calc = calculateTripFare({
        distanceKm: effectiveOneWayKm,
        tripType,
        pricePerKm: selectedVehicle.pricePerKm,
        baseFare: selectedVehicle.baseFare,
        twoWayAllowance: settings.twoWayDriverAllowance,
      });
      billableKm = calc.billableKm;
      distanceCharge = calc.distanceCharge;
      driverAllowance = calc.driverAllowance;
      subtotal = calc.totalFare;
    }

    let discount = 0;
    if (appliedCouponCode) {
      const coupon = activeCoupons.find(
        (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase(),
      );
      if (coupon && subtotal >= coupon.minFare) {
        discount =
          coupon.discountType === 'Percent'
            ? Math.min(coupon.maxDiscount, Math.round((subtotal * coupon.discountValue) / 100))
            : Math.min(coupon.maxDiscount || coupon.discountValue, coupon.discountValue);
      }
    }

    return {
      billableKm,
      distanceCharge,
      driverAllowance,
      subtotal,
      discount,
      totalFare: Math.max(100, subtotal - discount),
    };
  }, [
    selectedVehicle,
    effectiveOneWayKm,
    tripType,
    settings.twoWayDriverAllowance,
    bookingCategory,
    activeRentalPkg,
    appliedCouponCode,
    activeCoupons,
  ]);

  const myBookings = useMemo(() => {
    const own = bookings.filter((b) => b.customerId === customer.id);
    return own.length > 0 ? own : bookings;
  }, [bookings, customer.id]);

  const myOwnerRequests = useMemo(
    () => ownerRequests.filter((r) => r.customerId === customer.id),
    [ownerRequests, customer.id],
  );

  const liveBooking =
    myBookings.find((b) => b.status === 'On Trip') ||
    myBookings.find((b) => b.status === 'Confirmed') ||
    myBookings.find((b) => b.status === 'Waiting Driver') ||
    myBookings[0];

  const customerNotifications = notifications.filter(
    (n) => n.role === 'Customer' && (!n.targetId || n.targetId === customer.id),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const toggleSpecialPerson = (label: string) => {
    setSpecialPersons((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleApplyCoupon = (codeRaw?: string) => {
    const code = (codeRaw ?? couponInput).trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode('');
      return;
    }
    const found = activeCoupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      showToast(`Coupon "${code}" is invalid or expired.`);
      return;
    }
    if (fare.subtotal < found.minFare) {
      showToast(`Minimum fare of ${formatMoney(found.minFare)} required for ${found.code}.`);
      return;
    }
    setCouponInput(found.code);
    setAppliedCouponCode(found.code);
    showToast(`Coupon ${found.code} applied!`);
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    const res = await fetch(`/api/bookings/${cancelTarget.id}/cancel`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({reason: cancelReason, cancelledBy: 'Customer'}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not cancel booking.');
      return;
    }
    setCancelTarget(null);
    await onRefresh();
    showToast(`Booking ${cancelTarget.id} cancelled.`);
  };

  const handleRateBooking = async () => {
    if (!rateTarget) return;
    const res = await fetch(`/api/bookings/${rateTarget.id}/rate`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({rating: rateStars, comment: rateComment}),
    });
    if (res.ok) {
      setRateTarget(null);
      setRateComment('');
      await onRefresh();
      showToast(`Thank you for rating ${rateTarget.driverName} (${rateStars}★)!`);
    }
  };

  const handleTriggerSos = async () => {
    setSosBusy(true);
    try {
      const res = await fetch('/api/sos', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          bookingId: liveBooking?.id,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          location: liveBooking?.currentLocation || `${from} area`,
          message:
            sosMessage.trim() ||
            'Emergency help requested! Please contact me immediately.',
        }),
      });
      if (res.ok) {
        setShowSosModal(false);
        setSosMessage('');
        await onRefresh();
        showToast('SOS Alert sent to Super Admin control room immediately.');
      }
    } finally {
      setSosBusy(false);
    }
  };

  const handleSubmitOwnerVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oName.trim() || !oPhone.trim() || !oVehicleName.trim() || !oRegNo.trim()) {
      showToast('Owner name, phone, vehicle name, and plate number are required.');
      return;
    }
    setOSubmitting(true);
    try {
      const res = await fetch('/api/owner-requests', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerId: customer.id,
          ownerName: oName,
          ownerPhone: oPhone,
          ownerEmail: oEmail,
          vehicleName: oVehicleName,
          registrationNumber: oRegNo,
          vehicleType: oType,
          year: Number(oYear) || 2024,
          seats: Number(oSeats) || 4,
          fuelType: oFuel,
          city: oCity,
          expectedMonthlyRent: Number(oRent) || 25000,
          queryMessage: oMessage,
          photoUrl: oPhotoUrl,
          documents: oDocs,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Could not submit vehicle request.');
        return;
      }
      setOVehicleName('');
      setORegNo('');
      setOMessage('');
      setOPhotoUrl('');
      await onRefresh();
      showToast(`Vehicle rental request ${data.request?.id || ''} sent to Super Admin!`);
    } finally {
      setOSubmitting(false);
    }
  };

  const handleBookTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const dropValue =
      bookingCategory === 'Rental Package'
        ? to.trim() || `Local (${activeRentalPkg?.label || 'Hourly Package'})`
        : to.trim();
    if (!from.trim() || !dropValue || !selectedVehicle) {
      showToast('Please enter pickup, drop location, and select a vehicle.');
      return;
    }
    setSubmitting(true);
    try {
      const clientId = `TG-${Date.now().toString().slice(-5)}`;
      const result = await runOrQueueMutation({
        url: '/api/bookings',
        method: 'POST',
        body: {
          clientId,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          bookingCategory,
          airportDirection: bookingCategory === 'Airport' ? airportDirection : undefined,
          rentalPackageId:
            bookingCategory === 'Rental Package' ? activeRentalPkg?.id : undefined,
          from,
          to: dropValue,
          distanceKm:
            bookingCategory === 'Rental Package' && activeRentalPkg
              ? activeRentalPkg.kmLimit
              : effectiveOneWayKm,
          date,
          pickupTime,
          endPickupTime,
          passengers: Math.max(1, Number(passengers) || 1),
          tripType: bookingCategory === 'Rental Package' ? 'One way' : tripType,
          vehicleId: selectedVehicle.id,
          couponCode: appliedCouponCode || undefined,
          paymentMethod,
          paymentStatus: paymentMethod === 'Online' ? 'Paid' : 'Pending',
          specialPersons,
          specialRequirements,
          familySharingEnabled: sAutoShare,
        },
        label: `Book ${bookingCategory}: ${from} → ${dropValue}`,
        role: 'Customer',
        optimisticKind: 'create-booking',
        meta: {
          clientId,
          estimatedAmount: fare.totalFare,
          vehicleName: selectedVehicle.name,
          vehicleNumber: selectedVehicle.registrationNumber,
          ratePerKm: selectedVehicle.pricePerKm,
        },
      });
      if (!result.ok) {
        showToast(result.error || 'Could not submit booking.');
        return;
      }
      setAppliedCouponCode('');
      setCouponInput('');
      await onRefresh();
      setTab('Bookings');
      const bookingId = result.data?.booking?.id || clientId;
      showToast(
        result.offlineQueued
          ? `Saved offline (${bookingId}). Will auto-sync when internet returns.`
          : `Request ${bookingId} (${bookingCategory} · ${paymentMethod}) sent to Super Admin.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomerPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.85);
      setSPhotoUrl(dataUrl);
      setProfileError(null);
    } catch {
      setProfileError('Could not process profile photo. Please try another image.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setProfileError(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/customers/${customer.id}`,
        method: 'PATCH',
        body: {
          name: sName,
          phone: sPhone,
          email: sEmail,
          photoUrl: sPhotoUrl,
          defaultPickup: sDefaultPickup,
          emergencyContactName: sEmergencyName,
          emergencyContactPhone: sEmergencyPhone,
          autoShareLocation: sAutoShare,
          password: sNewPassword.trim() || undefined,
        },
        label: 'Update customer profile',
        role: 'Customer',
        optimisticKind: 'update-customer',
        meta: {customerId: customer.id},
      });
      if (!result.ok) {
        setProfileError(result.error || 'Could not update profile.');
        return;
      }
      setSNewPassword('');
      setEditingProfile(false);
      await onRefresh();
      showToast(
        result.offlineQueued
          ? 'Profile changes saved offline — will auto-sync when online.'
          : 'Profile updated successfully.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleShareLocation = async (booking: Booking) => {
    const shareUrl = `${window.location.origin}/?track=${booking.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${settings.companyName} Live Trip · ${booking.id}`,
          text: `Follow my trip (${booking.from} → ${booking.to}) with driver ${booking.driverName}:`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Fallback handled silently
    }
    setCopiedId(booking.id);
    setTimeout(() => setCopiedId(null), 2500);
    showToast(`Live tracking link copied for ${booking.id}`);
  };

  const toggleFamilySharing = async (booking: Booking) => {
    await runOrQueueMutation({
      url: `/api/bookings/${booking.id}/sharing`,
      method: 'PATCH',
      body: {enabled: !booking.familySharingEnabled},
      label: `Toggle family sharing (${booking.id})`,
      role: 'Customer',
      optimisticKind: 'toggle-sharing',
      meta: {bookingId: booking.id},
    });
    await onRefresh();
  };

  const renderCategorySelector = (compact = false) => (
    <div className="space-y-2.5">
      <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-4'} gap-1.5 p-1 bg-slate-100 rounded-xl`}>
        {(
          [
            {id: 'City Ride', label: 'City Ride'},
            {id: 'Rental Package', label: 'Hourly Rental'},
            {id: 'Outstation', label: 'Outstation'},
            {id: 'Airport', label: 'Airport'},
          ] as const
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setBookingCategory(cat.id);
              if (cat.id === 'Airport') {
                setTo(airportDirection === 'Drop' ? 'Madurai Airport' : customer.defaultPickup || 'Sivakasi');
                setFrom(airportDirection === 'Pickup' ? 'Madurai Airport' : customer.defaultPickup || 'Sivakasi');
              }
            }}
            className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              bookingCategory === cat.id
                ? 'bg-[var(--tg-primary)] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#111B2B]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {bookingCategory === 'Airport' && (
        <div className="flex items-center gap-2 text-xs">
          {(['Drop', 'Pickup'] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => {
                setAirportDirection(dir);
                if (dir === 'Drop') {
                  setFrom(customer.defaultPickup || 'Sivakasi');
                  setTo('Madurai Airport');
                } else {
                  setFrom('Madurai Airport');
                  setTo(customer.defaultPickup || 'Sivakasi');
                }
              }}
              className={`flex-1 h-9 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                airportDirection === dir
                  ? 'border-[var(--tg-accent)] bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                  : 'border-slate-200 bg-white text-[#475569]'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Airport {dir}</span>
            </button>
          ))}
        </div>
      )}

      {bookingCategory === 'Rental Package' && (
        <div className="grid grid-cols-3 gap-1.5">
          {rentalPackages
            .filter((p) => p.active)
            .map((pkg) => {
              const isSelected = activeRentalPkg?.id === pkg.id;
              const pkgPrice = selectedVehicle
                ? selectedVehicle.type === 'Sedan'
                  ? pkg.basePriceSedan
                  : selectedVehicle.type === 'SUV / MUV'
                    ? pkg.basePriceSuv
                    : pkg.basePriceVan
                : pkg.basePriceSedan;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--tg-accent)] bg-[var(--tg-accent-soft)]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-[11px] font-bold text-[#111B2B] leading-tight">
                    {pkg.hours}h · {pkg.kmLimit} km
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-[var(--tg-accent)] tabular-nums mt-0.5">
                    {formatMoney(pkgPrice)}
                  </p>
                  <p className="text-[9px] text-[#64748B]">
                    +₹{pkg.extraKmCharge}/km · +₹{pkg.extraHourCharge}/hr
                  </p>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );

  const renderPaymentAndCouponControls = () => (
    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#475569]">Payment Method</span>
        <div className="flex items-center gap-1.5">
          {(
            [
              {id: 'Online', label: 'Online / UPI', icon: CreditCard},
              {id: 'Cash', label: 'Cash', icon: Banknote},
            ] as const
          ).map((pm) => {
            const Icon = pm.icon;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                  paymentMethod === pm.id
                    ? 'border-[var(--tg-accent)] bg-white text-[var(--tg-accent)] shadow-xs'
                    : 'border-slate-200 bg-transparent text-[#64748B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{pm.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Promo code (e.g. WELCOME150)"
            className="w-full h-9 pl-8 pr-2 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-semibold text-[#111B2B]"
          />
        </div>
        <button
          type="button"
          onClick={() => handleApplyCoupon()}
          className="h-9 px-3 rounded-lg bg-[var(--tg-primary)] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
        >
          Apply
        </button>
      </div>

      {activeCoupons.length > 0 && !appliedCouponCode && (
        <div className="flex flex-wrap gap-1.5">
          {activeCoupons.slice(0, 3).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleApplyCoupon(c.code)}
              className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-white border border-dashed border-[var(--tg-accent-soft-border)] text-[var(--tg-accent)] hover:bg-[var(--tg-accent-soft)] cursor-pointer"
            >
              {c.code}
            </button>
          ))}
        </div>
      )}

      {appliedCouponCode && fare.discount > 0 && (
        <div className="flex items-center justify-between text-[11px] text-[#059669] font-semibold">
          <span>Coupon {appliedCouponCode} applied (−{formatMoney(fare.discount)})</span>
          <button
            type="button"
            onClick={() => {
              setAppliedCouponCode('');
              setCouponInput('');
            }}
            className="text-[#DC2626] cursor-pointer"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );

  const renderRentOutView = (wide = false) => {
    const ownerAttachedTrips = (request: OwnerVehicleRequest) => {
      if (!request.attachedVehicleId) return 0;
      return bookings.filter((b) => b.vehicleId === request.attachedVehicleId).length;
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#111B2B]">
              Rent Your Vehicle to {settings.companyName}
            </h3>
            <p className="text-xs text-[#64748B]">
              Submit your car photo &amp; RC documents for monthly rental attachment with guaranteed payouts
            </p>
          </div>
          <span className="text-xs font-semibold text-[#475569]">
            {myOwnerRequests.length} request{myOwnerRequests.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className={wide ? 'grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-5 items-start' : 'space-y-4'}>
          <form
            onSubmit={handleSubmitOwnerVehicle}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <h4 className="text-sm font-bold text-[#111B2B] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--tg-accent)]" />
              <span>Vehicle Rental Attachment Request</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Owner Name *</label>
                <input
                  type="text"
                  required
                  value={oName}
                  onChange={(e) => setOName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Contact Number *</label>
                <input
                  type="tel"
                  required
                  value={oPhone}
                  onChange={(e) => setOPhone(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Vehicle Name / Model *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ertiga VXi / Innova Hycross"
                  value={oVehicleName}
                  onChange={(e) => setOVehicleName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Registration Number *</label>
                <input
                  type="text"
                  required
                  placeholder="TN 67 XY 4567"
                  value={oRegNo}
                  onChange={(e) => setORegNo(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Vehicle Type</label>
                <select
                  value={oType}
                  onChange={(e) => setOType(e.target.value as Vehicle['type'])}
                  className="w-full h-9 px-2.5 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV / MUV">SUV / MUV</option>
                  <option value="Traveller Van">Traveller Van</option>
                  <option value="Executive Van">Executive Van</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Expected Monthly Rent (₹)</label>
                <input
                  type="number"
                  min={5000}
                  value={oRent}
                  onChange={(e) => setORent(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Model Year / Seats</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    value={oYear}
                    onChange={(e) => setOYear(e.target.value)}
                    placeholder="Year"
                    className="h-9 px-2 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                  />
                  <input
                    type="number"
                    value={oSeats}
                    onChange={(e) => setOSeats(e.target.value)}
                    placeholder="Seats"
                    className="h-9 px-2 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">Fuel &amp; City</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={oFuel}
                    onChange={(e) => setOFuel(e.target.value as Vehicle['fuelType'])}
                    className="h-9 px-2 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <option value="Diesel">Diesel</option>
                    <option value="Petrol">Petrol</option>
                    <option value="CNG">CNG</option>
                    <option value="EV">EV</option>
                  </select>
                  <input
                    type="text"
                    value={oCity}
                    onChange={(e) => setOCity(e.target.value)}
                    placeholder="City"
                    className="h-9 px-2 rounded-lg bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#111B2B] cursor-pointer">
                <Camera className="w-4 h-4 text-[var(--tg-accent)]" />
                <span>{oPhotoUrl ? 'Change Vehicle Photo' : 'Upload Vehicle Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await compressImageFile(file, 720, 0.8);
                    setOPhotoUrl(dataUrl);
                  }}
                />
              </label>
              {oPhotoUrl && (
                <img
                  src={oPhotoUrl}
                  alt="Uploaded vehicle preview"
                  className="w-14 h-10 rounded-lg object-cover border border-slate-200"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#64748B] flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                <span>Available Vehicle Documents</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    {key: 'rcBook', label: 'RC Book'},
                    {key: 'insurance', label: 'Insurance'},
                    {key: 'permit', label: 'Commercial Permit'},
                    {key: 'fitnessCert', label: 'Fitness (FC)'},
                    {key: 'puc', label: 'PUC'},
                  ] as const
                ).map((d) => {
                  const active = oDocs[d.key];
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setODocs((prev) => ({...prev, [d.key]: !prev[d.key]}))}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-300 text-[#059669]'
                          : 'bg-white border-slate-200 text-[#64748B]'
                      }`}
                    >
                      {active ? '✓ ' : ''}{d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={oMessage}
              onChange={(e) => setOMessage(e.target.value)}
              placeholder="Write your query: e.g. I have this vehicle available for monthly rental attachment with your company..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs"
            />

            <button
              type="submit"
              disabled={oSubmitting}
              className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {oSubmitting ? 'Submitting...' : 'Send Vehicle Request to Super Admin'}
            </button>
          </form>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[#111B2B]">
              My Submitted Vehicles &amp; Payout Status
            </h4>
            {myOwnerRequests.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 text-center text-xs text-[#64748B]">
                No vehicle rental requests yet. Submit your car details to earn monthly rental income.
              </div>
            ) : (
              myOwnerRequests.map((req) => {
                const agreed = req.agreedMonthlyRent || req.expectedMonthlyRent;
                const pending = req.status === 'Accepted' ? Math.max(0, agreed - (req.totalPaidToOwner || 0)) : 0;
                const reqPayouts = ownerPayouts.filter((p) => p.requestId === req.id);
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={req.photoUrl}
                        alt={req.vehicleName}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#64748B]">{req.id}</span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              req.status === 'Accepted'
                                ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                                : req.status === 'Rejected'
                                  ? 'bg-red-50 text-[#DC2626] border-red-200'
                                  : req.status === 'Inspector Coming' || req.status === 'Bring to Office'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-amber-50 text-[#C77B19] border-amber-200'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111B2B] truncate">{req.vehicleName}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {req.registrationNumber} · {req.vehicleType} · {formatMoney(agreed)}/mo
                        </p>
                      </div>
                    </div>

                    {req.adminMessage && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-[#334155]">
                        <p className="font-semibold text-[#111B2B] mb-0.5">Super Admin Update</p>
                        <p>{req.adminMessage}</p>
                        {req.inspectionDate && (
                          <p className="mt-1 font-medium text-[var(--tg-accent)]">
                            Schedule: {req.inspectionDate}
                            {req.inspectorName ? ` · Inspector: ${req.inspectorName} (${req.inspectorPhone})` : ''}
                            {req.officeAddress ? ` · Office: ${req.officeAddress}` : ''}
                          </p>
                        )}
                      </div>
                    )}

                    {req.status === 'Accepted' && (
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                        <div className="bg-slate-50 rounded-lg p-2">
                          <p className="font-mono text-sm font-bold text-[#111B2B] tabular-nums">
                            {ownerAttachedTrips(req)}
                          </p>
                          <p className="text-[10px] text-[#64748B]">Fleet Trips</p>
                        </div>
                        <div className="bg-emerald-50 rounded-lg p-2">
                          <p className="font-mono text-sm font-bold text-[#059669] tabular-nums">
                            {formatMoney(req.totalPaidToOwner || 0)}
                          </p>
                          <p className="text-[10px] text-[#059669]">Paid</p>
                        </div>
                        <div className="bg-amber-50 rounded-lg p-2">
                          <p className="font-mono text-sm font-bold text-[#C77B19] tabular-nums">
                            {formatMoney(pending)}
                          </p>
                          <p className="text-[10px] text-[#C77B19]">Pending</p>
                        </div>
                      </div>
                    )}

                    {reqPayouts.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1">
                        {reqPayouts.slice(0, 2).map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-[11px] text-[#475569]">
                            <span>{p.monthLabel} · {p.paymentMode} ({p.reference})</span>
                            <span className="font-mono font-semibold text-[#059669] tabular-nums">
                              +{formatMoney(p.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderBookingFormFields = (compact = false) => (
    <form onSubmit={handleBookTrip} className="space-y-4">
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
        {renderCategorySelector(compact)}
        <div className={compact ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              Pickup Location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#14845A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                list="tn-cities"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setCustomDistance('');
                }}
                placeholder="Enter pickup city or landmark"
                className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#111B2B] focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              Drop Location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#DC2626] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                list="tn-cities"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setCustomDistance('');
                }}
                placeholder="Enter destination"
                className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#111B2B] focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <datalist id="tn-cities">
          {KNOWN_LOCATIONS.map((c) => (
            <option key={c.name} value={c.name} />
          ))}
        </datalist>

        <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B]">
              One-way road distance{' '}
              {calcLoading ? '(calculating...)' : resolvedRoute?.source === 'osrm' ? '(live road)' : ''}:
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                value={customDistance !== '' ? customDistance : oneWayRoadKm}
                onChange={(e) => setCustomDistance(e.target.value)}
                aria-label="One way distance in kilometers"
                className="w-16 h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-right text-[#111B2B] tabular-nums"
              />
              <span className="font-mono text-xs font-semibold text-[#111B2B]">km</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#475569]">
            <span>Billable distance ({tripType}):</span>
            <span className="font-mono font-bold text-[var(--tg-accent)] tabular-nums">
              {fare.billableKm} km
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              Travel Date
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[var(--tg-accent)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 pl-8 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              Passengers
            </label>
            <div className="relative">
              <Users className="w-3.5 h-3.5 text-[var(--tg-accent)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={20}
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
                className="w-full h-10 pl-8 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B] tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              Pickup Time
            </label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-[var(--tg-accent)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="w-full h-10 pl-8 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
              End Pickup / Return
            </label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={endPickupTime}
                onChange={(e) => setEndPickupTime(e.target.value)}
                className="w-full h-10 pl-8 pr-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
            Trip Type
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            {(['One way', 'Two way'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTripType(type)}
                className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tripType === type
                    ? 'bg-white text-[var(--tg-accent)] shadow-xs'
                    : 'text-[#64748B] hover:text-[#111B2B]'
                }`}
              >
                {type === 'Two way' ? 'Two way (Round)' : 'One way'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {compact && renderFleetSelectorList()}

      {!compact && selectedVehicle && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={selectedVehicle.imageUrl}
              alt={selectedVehicle.name}
              referrerPolicy="no-referrer"
              className="w-16 h-12 rounded-xl object-cover bg-slate-100 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111B2B] truncate">
                {selectedVehicle.name}
              </p>
              <p className="text-[11px] text-[#64748B] truncate">
                {selectedVehicle.seats} seats · ₹{selectedVehicle.pricePerKm}/km · Base{' '}
                {formatMoney(selectedVehicle.baseFare)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDetailVehicle(selectedVehicle)}
            className="text-xs font-semibold text-[var(--tg-accent)] hover:underline shrink-0 cursor-pointer"
          >
            Specs
          </button>
        </div>
      )}

      {/* Special Persons & Assistance */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
        <div>
          <h4 className="text-xs font-bold text-[#111B2B]">
            Special Persons &amp; Assistance
          </h4>
          <p className="text-[11px] text-[#64748B] mt-0.5">
            Select any special passenger requirements
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SPECIAL_PERSON_OPTIONS.map((opt) => {
            const active = specialPersons.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleSpecialPerson(opt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--tg-primary)] text-white border-[var(--tg-primary)]'
                    : 'bg-slate-50 text-[#475569] border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        <textarea
          rows={2}
          value={specialRequirements}
          onChange={(e) => setSpecialRequirements(e.target.value)}
          placeholder="Additional pickup instructions, stops, or medical notes..."
          className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-[#111B2B] focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
        />
      </div>

      {/* Pre-Booking Fare Summary */}
      {selectedVehicle && (
        <div className="bg-[var(--tg-primary)] text-white rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>
              Distance ({fare.billableKm} km × ₹{selectedVehicle.pricePerKm}/km)
            </span>
            <span className="font-mono tabular-nums">
              {formatMoney(fare.distanceCharge)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Base Vehicle Charge</span>
            <span className="font-mono tabular-nums">
              {formatMoney(selectedVehicle.baseFare)}
            </span>
          </div>
          {fare.driverAllowance > 0 && (
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Two-Way Driver Allowance</span>
              <span className="font-mono tabular-nums">
                {formatMoney(fare.driverAllowance)}
              </span>
            </div>
          )}
          <div className="pt-2 border-t border-white/15 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-slate-300">Estimated Total Fare</p>
              <p className="text-[11px] text-blue-200">
                {selectedVehicle.name} · {tripType}
              </p>
            </div>
            <span className="font-mono text-xl font-bold tabular-nums">
              {formatMoney(fare.totalFare)}
            </span>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full h-12 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
      >
        {submitting ? 'Submitting Request...' : 'Send Trip Request to Super Admin'}
      </button>
    </form>
  );

  const renderFleetSelectorList = () => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h4 className="font-display text-sm font-bold text-[#111B2B]">
          Available Company Fleet
        </h4>
        <span className="text-xs text-[#64748B]">
          {vehicles.length} vehicles
        </span>
      </div>

      {vehicles.map((v) => {
        const isSel = v.id === selectedVehicle?.id;
        const estForVehicle = calculateTripFare({
          distanceKm: effectiveOneWayKm,
          tripType,
          pricePerKm: v.pricePerKm,
          baseFare: v.baseFare,
          twoWayAllowance: settings.twoWayDriverAllowance,
        });
        return (
          <div
            key={v.id}
            onClick={() => setSelectedVehicleId(v.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setSelectedVehicleId(v.id);
            }}
            className={`bg-white rounded-2xl p-3 border transition-all cursor-pointer flex items-center gap-3 ${
              isSel
                ? 'border-[var(--tg-accent)] ring-2 ring-[var(--tg-accent-soft)]'
                : 'border-slate-200/90 hover:border-slate-300'
            }`}
          >
            <div className="w-20 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={v.imageUrl}
                alt={v.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#111B2B] truncate">
                  {v.name}
                </p>
                <span className="font-mono text-xs font-bold text-[var(--tg-accent)] tabular-nums shrink-0">
                  ₹{v.pricePerKm}/km
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                {v.type} · {v.seats} seats · {v.year} · {v.ac ? 'AC' : 'Non-AC'}
              </p>
              <div className="flex items-center justify-between mt-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDetailVehicle(v);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                  <span>Full details</span>
                </button>
                <span className="font-mono text-xs font-bold text-[#111B2B] tabular-nums">
                  Est. {formatMoney(estForVehicle.totalFare)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderBookingsGrid = (twoCol = false) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[#111B2B]">
            My Bookings &amp; Pickup OTPs
          </h3>
          <p className="text-xs text-[#64748B]">
            OTP appears automatically once Super Admin assigns a verified driver
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-[#64748B] tabular-nums">
          {myBookings.length} total
        </span>
      </div>

      <div className={twoCol ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
        {myBookings.map((b) => (
          <div
            key={b.id}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-bold text-[#111B2B]">
                  {b.id}
                </span>
                <span className="text-xs text-[#64748B] ml-2">
                  {b.tripType} · {b.billableKm} km
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {b.syncPending && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md border bg-amber-50 text-amber-700 border-amber-200">
                    Queued offline
                  </span>
                )}
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${statusStyle(b.status)}`}
                >
                  {b.status}
                </span>
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-bold text-[#111B2B] truncate">
                  {b.from} → {b.to}
                </p>
                <p className="text-xs text-[#64748B]">
                  {b.bookingCategory || 'Outstation'} · {b.date} · {b.pickupTime} · {b.passengers} guests
                  {b.isAdvanceBooking ? ' · Advance' : ''}
                </p>
                <p className="text-[11px] text-[#475569]">
                  Payment: {b.paymentMethod || 'Cash'} ({b.paymentStatus || 'Pending'})
                  {b.couponCode ? ` · Promo ${b.couponCode}` : ''}
                </p>
              </div>
              <p className="font-mono text-sm font-bold text-[#111B2B] tabular-nums shrink-0">
                {formatMoney(b.estimatedAmount)}
              </p>
            </div>

            <div className="pt-2.5 border-t border-slate-100 text-xs flex items-center justify-between gap-2">
              <span className="text-[#475569] truncate">
                {b.vehicleName} ({b.vehicleNumber})
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {b.driverPhotoUrl && (
                  <img
                    src={b.driverPhotoUrl}
                    alt={b.driverName}
                    className="w-6 h-6 rounded-full object-cover border border-slate-200"
                  />
                )}
                <span className="text-[#475569] font-medium">{b.driverName}</span>
              </div>
            </div>

            {(b.status === 'Waiting Driver' || b.status === 'Confirmed') && b.otp && (
              <div
                className="rounded-xl p-3 flex items-center justify-between border"
                style={{
                  backgroundColor: 'var(--tg-accent-soft)',
                  borderColor: 'var(--tg-accent-soft-border)',
                }}
              >
                <div>
                  <p className="text-[11px] font-semibold text-[var(--tg-accent)]">
                    Pickup Start OTP (Customer Only)
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Share this PIN with {b.driverName} to begin ride
                  </p>
                </div>
                <span className="font-mono text-xl font-bold tracking-widest text-[var(--tg-primary)] bg-white px-3 py-1 rounded-lg border border-slate-200 tabular-nums">
                  {b.otp}
                </span>
              </div>
            )}

            {b.status === 'On Trip' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab('Track')}
                  className="flex-1 h-10 rounded-xl bg-[#14845A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Track Live</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareLocation(b)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Location</span>
                </button>
              </div>
            )}

            {(b.status === 'Pending' || b.status === 'Waiting Driver' || b.status === 'Confirmed') && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(b);
                    setCancelReason('Change in travel plans');
                  }}
                  className="text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  Cancel Booking
                </button>
              </div>
            )}

            {b.status === 'Completed' && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                {b.rating ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>Rated {b.rating}/5 {b.reviewComment ? `· "${b.reviewComment}"` : ''}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRateTarget(b);
                      setRateStars(5);
                      setRateComment('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Rate Driver</span>
                  </button>
                )}
              </div>
            )}

            {b.status === 'Cancelled' && b.cancelReason && (
              <p className="text-[11px] text-[#DC2626] bg-red-50 border border-red-200/70 rounded-lg px-2.5 py-1.5">
                Cancelled: {b.cancelReason}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderTrackView = (wide = false) => (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-[#111B2B]">
          Live Trip &amp; Safety
        </h3>
        <p className="text-xs text-[#64748B]">
          Follow live movement and share your route link with family
        </p>
      </div>

      {liveBooking ? (
        <div className={wide ? 'grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5 items-start' : 'space-y-4'}>
          <LiveRouteMap booking={liveBooking} heightClass={wide ? 'h-80' : 'h-56'} />

          <div className="space-y-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#111B2B]">
                  {liveBooking.id}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${statusStyle(liveBooking.status)}`}
                >
                  {liveBooking.status}
                </span>
              </div>
              <p className="text-sm font-bold text-[#111B2B]">
                {liveBooking.from} → {liveBooking.to}
              </p>
              <p className="text-xs text-[#64748B]">{liveBooking.currentLocation}</p>
              <div className="pt-2 border-t border-slate-100 text-xs text-[#475569] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {liveBooking.driverPhotoUrl && (
                    <img
                      src={liveBooking.driverPhotoUrl}
                      alt={liveBooking.driverName}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  )}
                  <span>Driver: {liveBooking.driverName}</span>
                </div>
                <span className="font-mono">{liveBooking.vehicleNumber}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#111B2B]">
                    Share Live Location
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Anyone with this link can watch your trip progress
                  </p>
                </div>
                <ShieldCheck className="w-5 h-5 text-[#14845A]" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleShareLocation(liveBooking)}
                  className="h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedId === liveBooking.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Share Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSharePreview(liveBooking.id)}
                  className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#111B2B] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Live Link</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-[#111B2B]">
                  Family sharing enabled
                </span>
                <button
                  type="button"
                  onClick={() => toggleFamilySharing(liveBooking)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    liveBooking.familySharingEnabled
                      ? 'bg-emerald-50 text-[#14845A]'
                      : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {liveBooking.familySharingEnabled ? 'Active' : 'Paused'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-[#64748B]">
          No active bookings yet. Book a trip from the Book Ride tab.
        </div>
      )}
    </div>
  );

  const renderSettingsView = (wide = false) => (
    <form onSubmit={handleSaveSettings} className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-[#111B2B]">
          Customer Settings &amp; Theme
        </h3>
        <p className="text-xs text-[#64748B]">
          Manage your profile defaults, app color theme, and offline sync
        </p>
      </div>

      <div className={wide ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start' : 'space-y-4'}>
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={sPhone}
                  onChange={(e) => setSPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Default Pickup City
                </label>
                <input
                  type="text"
                  value={sDefaultPickup}
                  onChange={(e) => setSDefaultPickup(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-[#111B2B]">
              Safety &amp; Emergency Contact
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={sEmergencyName}
                  onChange={(e) => setSEmergencyName(e.target.value)}
                  placeholder="Family member"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  value={sEmergencyPhone}
                  onChange={(e) => setSEmergencyPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs cursor-pointer">
              <span className="font-medium text-[#111B2B]">
                Auto-enable live location sharing on new rides
              </span>
              <input
                type="checkbox"
                checked={sAutoShare}
                onChange={(e) => setSAutoShare(e.target.checked)}
                className="w-4 h-4 accent-[var(--tg-accent)]"
              />
            </label>
          </div>
        </div>

        <div className="space-y-4">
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
        </div>
      </div>
    </form>
  );

  const renderProfileView = (wide = false) => (
    <div className="space-y-4 max-w-2xl">
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-3">
        {customer.photoUrl ? (
          <img
            src={customer.photoUrl}
            alt={customer.name}
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
        ) : (
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center font-display font-bold text-xl text-[var(--tg-accent)] shrink-0"
            style={{backgroundColor: 'var(--tg-accent-soft)'}}
          >
            {customer.name.charAt(0)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-[#111B2B] truncate">
            {customer.name}
          </h4>
          <p className="text-xs text-[#64748B] truncate font-mono">
            {customer.phone}
          </p>
          <p className="text-[11px] text-[#64748B] truncate">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!editingProfile) {
              setSName(customer.name);
              setSPhone(customer.phone);
              setSEmail(customer.email);
              setSPhotoUrl(customer.photoUrl || '');
              setSDefaultPickup(customer.defaultPickup || 'Sivakasi');
              setSEmergencyName(customer.emergencyContactName || '');
              setSEmergencyPhone(customer.emergencyContactPhone || '');
              setSAutoShare(customer.autoShareLocation ?? true);
              setSNewPassword('');
              setProfileError(null);
            }
            setEditingProfile((prev) => !prev);
          }}
          className="h-9 px-3 rounded-xl bg-[var(--tg-accent-soft)] hover:bg-[var(--tg-accent)] hover:text-white text-[var(--tg-accent)] text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
        >
          {editingProfile ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
          <span>{editingProfile ? 'Cancel' : 'Edit Profile'}</span>
        </button>
      </div>

      {editingProfile ? (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3.5"
        >
          <h4 className="font-display text-sm font-bold text-[#111B2B]">
            Edit Customer Profile
          </h4>

          {/* Photo upload */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {sPhotoUrl ? (
                <img
                  src={sPhotoUrl}
                  alt="Profile preview"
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
                  <span>{sPhotoUrl ? 'Change' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomerPhotoChange}
                    className="hidden"
                  />
                </label>
                {sPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setSPhotoUrl('')}
                    className="text-[11px] font-semibold text-[#DC2626] cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>

            <div className={wide ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'space-y-2.5'}>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={sPhone}
                  onChange={(e) => setSPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-[#111B2B]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Default Pickup City
                </label>
                <input
                  type="text"
                  value={sDefaultPickup}
                  onChange={(e) => setSDefaultPickup(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
              />
            </div>

            <div className={wide ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100' : 'space-y-2.5 pt-2 border-t border-slate-100'}>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Emergency Contact Name
                </label>
                <input
                  type="text"
                  value={sEmergencyName}
                  onChange={(e) => setSEmergencyName(e.target.value)}
                  placeholder="Family member"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Emergency Phone
                </label>
                <input
                  type="tel"
                  value={sEmergencyPhone}
                  onChange={(e) => setSEmergencyPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                New Password (Optional)
              </label>
              <input
                type="password"
                value={sNewPassword}
                onChange={(e) => setSNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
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
              disabled={savingSettings}
              className="flex-1 h-10 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[#64748B]">Customer ID</span>
            <span className="font-mono font-semibold text-[#111B2B]">{customer.id}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#64748B]">Default Pickup</span>
            <span className="font-semibold text-[#111B2B]">
              {customer.defaultPickup || 'Not set'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#64748B]">Emergency Contact</span>
            <span className="font-semibold text-[#111B2B] text-right">
              {customer.emergencyContactName
                ? `${customer.emergencyContactName} (${customer.emergencyContactPhone || '—'})`
                : 'Not set'}
            </span>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3">
        <h4 className="text-xs font-bold text-[#111B2B]">Recent Notifications</h4>
        {customerNotifications.length === 0 ? (
          <p className="text-xs text-[#64748B]">No notifications yet.</p>
        ) : (
          customerNotifications.slice(0, 5).map((n) => (
            <div
              key={n.id}
              className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
            >
              <p className="text-xs font-semibold text-[#111B2B]">{n.title}</p>
              <p className="text-[11px] text-[#64748B] mt-0.5">{n.message}</p>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="w-full h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#DC2626] hover:bg-red-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out</span>
      </button>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-3 sm:py-5 space-y-4">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[var(--tg-primary)] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 max-w-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Customer Experience Switcher: Website vs Mobile App */}
      <div className="px-1 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center p-1 bg-white/90 border border-slate-200/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => setExperienceMode('website')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                experienceMode === 'website'
                  ? 'bg-[var(--tg-primary)] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExperienceMode('app');
                if (tab === 'Fleet' || tab === 'Book') setTab('Home');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                experienceMode === 'app'
                  ? 'bg-[var(--tg-primary)] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile App</span>
            </button>
          </div>
          <span className="hidden md:inline text-xs text-[#64748B]">
            Signed in as <strong className="text-[#0F172A] font-semibold">{customer.name}</strong>
          </span>
        </div>

        <span className="text-[11px] font-medium text-[#64748B] hidden sm:inline">
          {experienceMode === 'website' ? 'Desktop Preview' : 'Mobile Preview'}
        </span>
      </div>

      {experienceMode === 'website' ? (
        <MonitorStandFrame
          brandLabel={settings.companyName}
          pageUrl={`https://${settings.companyName.toLowerCase().replace(/\s+/g, '')}.app/${tab.toLowerCase()}`}
          overlay={
            <SideDrawer
              open={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              title={settings.companyName}
              subtitle={customer.name}
              items={
                [
                  {id: 'Home', label: 'Home', icon: Home},
                  {id: 'Fleet', label: 'Fleet Vehicles', icon: Car, count: vehicles.length},
                  {id: 'Book', label: 'Book a Ride', icon: MapPin},
                  {id: 'RentOut', label: 'Rent Out Vehicle', icon: Building2},
                  {id: 'Bookings', label: 'My Trips', icon: ReceiptText, count: myBookings.length},
                  {id: 'Track', label: 'Live Track', icon: Navigation},
                  {id: 'Settings', label: 'Settings', icon: Settings},
                  {id: 'Profile', label: 'Profile', icon: UserCircle2},
                ] satisfies DrawerMenuItem[]
              }
              activeId={tab}
              onSelect={(id) => setTab(id as CustomerTab)}
              onSignOut={onSignOut}
            />
          }
        >
          <div className="space-y-5 min-h-full flex flex-col justify-between">
            <div className="space-y-5">
              {/* Clean Website Header — Menu Drawer + Enlarged Logo + 5 concise links (no overflow scroll) */}
              <div className="bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] rounded-xl px-4 py-2 min-h-[72px] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    aria-label="Open menu"
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#0F172A] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Menu className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('Home')}
                    className="flex items-center gap-2.5 font-display text-base font-extrabold tracking-tight text-[var(--tg-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <AppLogo size="sm" />
                    <span>{settings.companyName}</span>
                  </button>
                </div>

                <nav className="hidden md:flex items-center gap-5">
                  {(
                    [
                      {id: 'Home', label: 'Home'},
                      {id: 'Fleet', label: 'Fleet'},
                      {id: 'Book', label: 'Book Ride'},
                      {id: 'Bookings', label: `Trips (${myBookings.length})`},
                      {id: 'Track', label: 'Live Track'},
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                        tab === item.id
                          ? 'border-[var(--tg-accent)] text-[var(--tg-accent)]'
                          : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowSosModal(true)}
                    className="h-9 px-3 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>SOS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('Book')}
                    className="h-9 px-4 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    Book Now
                  </button>
                </div>
              </div>

              {/* PAGE 1: HOME (Single-screen overview, zero scrolling) */}
              {tab === 'Home' && (
                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-5 items-stretch">
                  <div className="relative rounded-2xl overflow-hidden bg-[var(--tg-primary)] text-white min-h-[340px] flex items-end">
                    <img
                      src="/src/assets/images/hero_travel_suv_1796276072648.jpg"
                      alt={`${settings.companyName} touring vehicle on highway`}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-75"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(15,23,42,0.92) 18%, rgba(15,23,42,0.45) 60%, rgba(15,23,42,0.18) 100%)',
                      }}
                    />
                    <div className="relative z-10 p-6 sm:p-7 space-y-3 max-w-xl">
                      <p className="text-xs font-medium text-blue-200">
                        {settings.companyName} · Instant road distance &amp; verified drivers
                      </p>
                      <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance leading-tight">
                        Outstation &amp; airport journeys with upfront fares.
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        Compare vehicles on our Fleet page, estimate road distance and fare instantly, or book your trip directly.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setTab('Book')}
                          className="px-4 py-2.5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Open Booking Page
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('Fleet')}
                          className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-xs cursor-pointer whitespace-nowrap"
                        >
                          Browse Fleet ({vehicles.length})
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Quick Route & Fare Estimator */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#111B2B]">
                          Quick Fare &amp; Route Preview
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {effectiveOneWayKm} km one-way · {fare.billableKm} km ({tripType})
                        </p>
                      </div>
                      <span className="font-mono text-base font-bold text-[var(--tg-accent)] tabular-nums">
                        Est. {formatMoney(fare.totalFare)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        list="tn-cities"
                        value={from}
                        onChange={(e) => {
                          setFrom(e.target.value);
                          setCustomDistance('');
                        }}
                        placeholder="Pickup city"
                        className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#111B2B]"
                      />
                      <input
                        type="text"
                        list="tn-cities"
                        value={to}
                        onChange={(e) => {
                          setTo(e.target.value);
                          setCustomDistance('');
                        }}
                        placeholder="Drop city"
                        className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#111B2B]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={selectedVehicle?.id || ''}
                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                        className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                      >
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} (₹{v.pricePerKm}/km)
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                        {(['One way', 'Two way'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setTripType(type)}
                            className={`rounded-lg text-[11px] font-semibold cursor-pointer ${
                              tripType === type
                                ? 'bg-white text-[var(--tg-accent)] shadow-xs'
                                : 'text-[#64748B]'
                            }`}
                          >
                            {type === 'Two way' ? '2-Way' : '1-Way'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <LiveRouteMap
                      booking={null}
                      fromFallback={from}
                      toFallback={to}
                      overrideCoords={resolvedRoute || undefined}
                      overrideDistanceKm={effectiveOneWayKm}
                      overrideEtaMinutes={resolvedRoute?.etaMinutes}
                      heightClass="h-40"
                    />

                    <button
                      type="button"
                      onClick={() => setTab('Book')}
                      className="w-full h-10 rounded-xl bg-[var(--tg-primary)] hover:opacity-95 text-white text-xs font-semibold cursor-pointer"
                    >
                      Continue to Full Booking Form →
                    </button>
                  </div>
                </div>
              )}

              {/* PAGE 2: DEDICATED FLEET DIRECTORY PAGE */}
              {tab === 'Fleet' && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#111B2B]">
                        Company Fleet Directory
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Estimated for {from} → {to} ({fare.billableKm} km · {tripType})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('Book')}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#111B2B] cursor-pointer"
                    >
                      Go to Booking Form →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {vehicles.map((v) => {
                      const isSel = v.id === selectedVehicle?.id;
                      const estForVehicle = calculateTripFare({
                        distanceKm: effectiveOneWayKm,
                        tripType,
                        pricePerKm: v.pricePerKm,
                        baseFare: v.baseFare,
                        twoWayAllowance: settings.twoWayDriverAllowance,
                      });
                      return (
                        <div
                          key={v.id}
                          onClick={() => setSelectedVehicleId(v.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setSelectedVehicleId(v.id);
                          }}
                          className={`bg-white rounded-2xl border overflow-hidden cursor-pointer transition-all flex flex-col ${
                            isSel
                              ? 'border-[var(--tg-accent)] ring-2 ring-[var(--tg-accent-soft)]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="h-36 bg-slate-100 overflow-hidden">
                            <img
                              src={v.imageUrl}
                              alt={v.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm font-bold text-[#111B2B]">{v.name}</h3>
                                <span className="font-mono text-xs font-bold text-[var(--tg-accent)] tabular-nums shrink-0">
                                  ₹{v.pricePerKm}/km
                                </span>
                              </div>
                              <p className="text-[11px] text-[#64748B] mt-0.5">
                                {v.type} · {v.seats} seats · {v.year} · {v.ac ? 'AC' : 'Non-AC'}
                              </p>
                              <p className="text-xs text-[#475569] mt-1.5 line-clamp-2">
                                {v.description}
                              </p>
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDetailVehicle(v);
                                }}
                                className="text-xs font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                              >
                                Full specs
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedVehicleId(v.id);
                                  setTab('Book');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white font-mono text-[11px] font-bold tabular-nums cursor-pointer"
                              >
                                Book · {formatMoney(estForVehicle.totalFare)}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* PAGE 3: DEDICATED BOOKING ENGINE PAGE (Side-by-side 2-col, no vertical scrolling) */}
              {tab === 'Book' && (
                <form
                  onSubmit={handleBookTrip}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start"
                >
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#111B2B]">
                        Route &amp; Schedule
                      </h3>
                      <span className="font-mono text-xs font-semibold text-[var(--tg-accent)] tabular-nums">
                        {fare.billableKm} km ({bookingCategory})
                      </span>
                    </div>
                    {renderCategorySelector(false)}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Pickup Location
                        </label>
                        <input
                          type="text"
                          list="tn-cities"
                          value={from}
                          onChange={(e) => {
                            setFrom(e.target.value);
                            setCustomDistance('');
                          }}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#111B2B]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Drop Location
                        </label>
                        <input
                          type="text"
                          list="tn-cities"
                          value={to}
                          onChange={(e) => {
                            setTo(e.target.value);
                            setCustomDistance('');
                          }}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#111B2B]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Date
                        </label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Pickup
                        </label>
                        <input
                          type="time"
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Return / End
                        </label>
                        <input
                          type="time"
                          value={endPickupTime}
                          onChange={(e) => setEndPickupTime(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Passengers
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={passengers}
                          onChange={(e) => setPassengers(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          1-Way km {calcLoading ? '...' : ''}
                        </label>
                        <input
                          type="number"
                          min={5}
                          value={customDistance !== '' ? customDistance : oneWayRoadKm}
                          onChange={(e) => setCustomDistance(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs font-semibold text-[#111B2B] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#64748B] block mb-1">
                          Trip Type
                        </label>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl h-10">
                          {(['One way', 'Two way'] as const).map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setTripType(type)}
                              className={`rounded-lg text-[11px] font-semibold cursor-pointer ${
                                tripType === type
                                  ? 'bg-white text-[var(--tg-accent)] shadow-xs'
                                  : 'text-[#64748B]'
                              }`}
                            >
                              {type === 'Two way' ? '2-Way' : '1-Way'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-[#64748B]">
                          Vehicle Selection
                        </label>
                        <button
                          type="button"
                          onClick={() => setTab('Fleet')}
                          className="text-[11px] font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                        >
                          Compare in Fleet →
                        </button>
                      </div>
                      <select
                        value={selectedVehicle?.id || ''}
                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111B2B]"
                      >
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} · {v.seats} seats · ₹{v.pricePerKm}/km
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5">
                      <h4 className="text-xs font-bold text-[#111B2B]">
                        Special Persons &amp; Assistance
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {SPECIAL_PERSON_OPTIONS.map((opt) => {
                          const active = specialPersons.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleSpecialPerson(opt)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[var(--tg-primary)] text-white border-[var(--tg-primary)]'
                                  : 'bg-slate-50 text-[#475569] border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        rows={2}
                        value={specialRequirements}
                        onChange={(e) => setSpecialRequirements(e.target.value)}
                        placeholder="Pickup landmarks, stops, or medical notes..."
                        className="w-full rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs text-[#111B2B]"
                      />
                    </div>

                    {renderPaymentAndCouponControls()}

                    {selectedVehicle && (
                      <div className="bg-[var(--tg-primary)] text-white rounded-2xl p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>
                            {bookingCategory === 'Rental Package'
                              ? `Package (${activeRentalPkg?.label || 'Hourly'})`
                              : `Distance (${fare.billableKm} km × ₹${selectedVehicle.pricePerKm}/km)`}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatMoney(fare.distanceCharge)}
                          </span>
                        </div>
                        {bookingCategory !== 'Rental Package' && (
                          <div className="flex items-center justify-between text-xs text-slate-300">
                            <span>Base Charge + Allowance</span>
                            <span className="font-mono tabular-nums">
                              {formatMoney(selectedVehicle.baseFare + fare.driverAllowance)}
                            </span>
                          </div>
                        )}
                        {fare.discount > 0 && (
                          <div className="flex items-center justify-between text-xs text-emerald-300">
                            <span>Promo Discount ({appliedCouponCode})</span>
                            <span className="font-mono tabular-nums">
                              −{formatMoney(fare.discount)}
                            </span>
                          </div>
                        )}
                        <div className="pt-2 border-t border-white/15 flex items-center justify-between">
                          <div>
                            <p className="text-[11px] text-slate-300">Estimated Total</p>
                            <p className="text-[11px] text-blue-200">
                              {selectedVehicle.name} · {paymentMethod}
                            </p>
                          </div>
                          <span className="font-mono text-xl font-bold tabular-nums">
                            {formatMoney(fare.totalFare)}
                          </span>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                    >
                      {submitting ? 'Submitting Request...' : 'Send Trip Request to Super Admin'}
                    </button>
                  </div>
                </form>
              )}

              {tab === 'RentOut' && renderRentOutView(true)}
              {tab === 'Bookings' && renderBookingsGrid(true)}
              {tab === 'Track' && renderTrackView(true)}
              {tab === 'Settings' && renderSettingsView(true)}
              {tab === 'Profile' && renderProfileView(true)}
            </div>
          </div>
        </MonitorStandFrame>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-8 items-start">
          {/* LEFT: Customer Mobile App inside clean phone frame (no stand) */}
          <MobileStandFrame
            deviceLabel="Customer Mobile App"
            overlay={
              <SideDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                title={settings.companyName}
                subtitle={customer.name}
                items={
                  [
                    {id: 'Home', label: 'Book a Ride', icon: Home},
                    {id: 'RentOut', label: 'Rent Out Vehicle', icon: Building2},
                    {id: 'Bookings', label: 'My Trips', icon: ReceiptText, count: myBookings.length},
                    {id: 'Track', label: 'Live Track', icon: Navigation},
                    {id: 'Settings', label: 'Settings', icon: Settings},
                    {id: 'Profile', label: 'Profile', icon: UserCircle2},
                  ] satisfies DrawerMenuItem[]
                }
                activeId={tab}
                onSelect={(id) => setTab(id as CustomerTab)}
                onSignOut={onSignOut}
              />
            }
          >
            <div className="flex flex-col flex-1 min-h-0">
            <div className="bg-white px-3 py-2.5 min-h-[66px] border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open menu"
                  className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#0F172A] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <AppLogo size="xs" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#64748B] truncate leading-tight">
                    {settings.companyName} App
                  </p>
                  <h2 className="font-display text-sm font-bold text-[#111B2B] truncate leading-tight">
                    Hi, {customer.name.split(' ')[0]}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSosModal(true)}
                  className="text-[10px] font-bold text-white bg-[#DC2626] px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  SOS
                </button>
                <button
                  type="button"
                  onClick={() => setTab('Bookings')}
                  className="text-xs font-semibold text-[var(--tg-accent)] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  style={{backgroundColor: 'var(--tg-accent-soft)'}}
                >
                  {myBookings.length}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {tab === 'Home' && (
                <>
                  <div className="relative rounded-2xl overflow-hidden bg-[var(--tg-primary)] text-white h-40">
                    <img
                      src="/src/assets/images/hero_travel_suv_1796276072648.jpg"
                      alt={`${settings.companyName} touring SUV on scenic highway`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div
                      className="absolute inset-0 p-4 flex flex-col justify-end"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(15,23,42,0.92), rgba(15,23,42,0.45), transparent)',
                      }}
                    >
                      <p className="text-[11px] font-medium text-blue-200">
                        City · Hourly Rental · Outstation · Airport
                      </p>
                      <h3 className="font-display text-xl font-bold leading-tight mt-0.5">
                        Book your next ride
                      </h3>
                    </div>
                  </div>
                  {renderBookingFormFields(true)}
                  {renderPaymentAndCouponControls()}
                </>
              )}

              {tab === 'RentOut' && renderRentOutView(false)}
              {tab === 'Bookings' && renderBookingsGrid(false)}
              {tab === 'Track' && renderTrackView(false)}
              {tab === 'Settings' && renderSettingsView(false)}
              {tab === 'Profile' && renderProfileView(false)}
            </div>

            <nav className="bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-5 h-16 shrink-0">
              {(
                [
                  {id: 'Home', icon: Home, label: 'Book'},
                  {id: 'RentOut', icon: Building2, label: 'Rent Out'},
                  {id: 'Bookings', icon: ReceiptText, label: 'Trips'},
                  {id: 'Track', icon: Navigation, label: 'Track'},
                  {id: 'Profile', icon: UserCircle2, label: 'Profile'},
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`relative flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      active ? 'text-[var(--tg-accent)]' : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 w-8 h-0.5 rounded-b-full bg-[var(--tg-accent)]"
                      />
                    )}
                    <Icon className="w-[18px] h-[18px]" />
                    <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            </div>
          </MobileStandFrame>

          {/* RIGHT (Desktop Companion Context): Live Route Map, Fare Breakdown & Active OTP */}
          <div className="hidden lg:flex flex-col gap-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111B2B]">
                    Live Route &amp; Fare Preview
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Updates dynamically with real road distance as you change cities, trip type, or vehicle
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[var(--tg-accent)] tabular-nums">
                  {effectiveOneWayKm} km one-way · {fare.billableKm} km billable ({tripType})
                </span>
              </div>

              <LiveRouteMap
                booking={tab === 'Track' ? liveBooking : null}
                fromFallback={from}
                toFallback={to}
                overrideCoords={resolvedRoute || undefined}
                overrideDistanceKm={effectiveOneWayKm}
                overrideEtaMinutes={resolvedRoute?.etaMinutes}
                heightClass="h-72"
              />

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-[#64748B]">Selected Vehicle</p>
                  <p className="text-sm font-bold text-[#111B2B] mt-0.5">
                    {selectedVehicle?.name}
                  </p>
                  <p className="font-mono text-xs text-[#64748B]">
                    {selectedVehicle?.registrationNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Schedule Window</p>
                  <p className="text-sm font-bold text-[#111B2B] mt-0.5 tabular-nums">
                    {pickupTime} – {endPickupTime}
                  </p>
                  <p className="text-xs text-[#64748B]">{date}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Estimated Value</p>
                  <p className="font-mono text-xl font-bold text-[var(--tg-accent)] mt-0.5 tabular-nums">
                    {formatMoney(fare.totalFare)}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    ₹{selectedVehicle?.pricePerKm}/km · {fare.billableKm} billable km
                  </p>
                </div>
              </div>
            </div>

            {liveBooking && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between gap-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    Latest Active Booking · {liveBooking.id}
                  </p>
                  <h4 className="font-display text-base font-bold text-[#111B2B]">
                    {liveBooking.from} → {liveBooking.to}
                  </h4>
                  <p className="text-xs text-[#475569]">
                    Status: <span className="font-semibold">{liveBooking.status}</span> · Driver:{' '}
                    <span className="font-semibold">{liveBooking.driverName}</span>
                  </p>
                </div>

                {liveBooking.otp ? (
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-[var(--tg-accent)]">
                        Customer Pickup OTP
                      </p>
                      <p className="font-mono text-2xl font-bold tracking-widest text-[var(--tg-primary)] tabular-nums">
                        {liveBooking.otp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShareLocation(liveBooking)}
                      className="px-4 py-2.5 rounded-xl bg-[var(--tg-primary)] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Share Link</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-[#C77B19] font-semibold">
                    Waiting for Super Admin to assign a free driver
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {detailVehicle && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="relative h-48 bg-slate-100">
              <img
                src={detailVehicle.imageUrl}
                alt={detailVehicle.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetailVehicle(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#111B2B] flex items-center justify-center shadow-xs cursor-pointer"
                aria-label="Close vehicle details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[var(--tg-accent)] font-semibold">
                    {detailVehicle.id} · {detailVehicle.registrationNumber}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#111B2B] mt-0.5">
                    {detailVehicle.name}
                  </h3>
                </div>
                <span className="font-mono text-sm font-bold text-[#111B2B] tabular-nums">
                  ₹{detailVehicle.pricePerKm}/km
                </span>
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">
                {detailVehicle.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                <div>
                  <span className="text-[#64748B] block">Model Year</span>
                  <span className="font-semibold text-[#111B2B] tabular-nums">
                    {detailVehicle.year}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Seating &amp; AC</span>
                  <span className="font-semibold text-[#111B2B]">
                    {detailVehicle.seats} Seats · {detailVehicle.ac ? 'AC' : 'Non-AC'}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Fuel &amp; Base Fare</span>
                  <span className="font-semibold text-[#111B2B] tabular-nums">
                    {detailVehicle.fuelType} · {formatMoney(detailVehicle.baseFare)}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Luggage Space</span>
                  <span className="font-semibold text-[#111B2B]">
                    {detailVehicle.luggageCapacity}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-xs text-[#64748B] block mb-1.5">
                  Included Amenities
                </span>
                <p className="text-xs font-medium text-[#111B2B]">
                  {detailVehicle.features.join(' · ')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedVehicleId(detailVehicle.id);
                  setDetailVehicle(null);
                }}
                className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Car className="w-4 h-4" />
                <span>Select {detailVehicle.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-bold text-[#111B2B]">
                Cancel Booking {cancelTarget.id}
              </h4>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#64748B]">
              {cancelTarget.from} → {cancelTarget.to} ({formatMoney(cancelTarget.estimatedAmount)})
            </p>
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 h-10 rounded-xl bg-slate-100 text-xs font-semibold text-[#111B2B] cursor-pointer"
              >
                Keep Ride
              </button>
              <button
                type="button"
                onClick={handleCancelBooking}
                className="flex-1 h-10 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {rateTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-bold text-[#111B2B]">
                Rate {rateTarget.driverName}
              </h4>
              <button
                type="button"
                onClick={() => setRateTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#64748B]">
              Trip {rateTarget.id} · {rateTarget.from} → {rateTarget.to}
            </p>
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRateStars(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rateStars
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={rateComment}
              onChange={(e) => setRateComment(e.target.value)}
              placeholder="Share feedback on driving, punctuality & vehicle comfort..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
            />
            <button
              type="button"
              onClick={handleRateBooking}
              className="w-full h-10 rounded-xl bg-[var(--tg-accent)] text-white text-xs font-semibold cursor-pointer"
            >
              Submit {rateStars}★ Review
            </button>
          </div>
        </div>
      )}

      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-bold text-[#DC2626] flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span>SOS Emergency Help</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowSosModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="tel:100"
                className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-center font-bold text-[#DC2626]"
              >
                Police · 100
              </a>
              <a
                href="tel:108"
                className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-center font-bold text-[#DC2626]"
              >
                Ambulance · 108
              </a>
              <a
                href={`tel:${settings.supportPhone}`}
                className="p-2.5 rounded-xl bg-slate-100 text-center font-semibold text-[#111B2B] col-span-2"
              >
                24/7 Control Room: {settings.supportPhone}
              </a>
              {customer.emergencyContactPhone && (
                <a
                  href={`tel:${customer.emergencyContactPhone}`}
                  className="p-2.5 rounded-xl bg-slate-100 text-center font-semibold text-[#111B2B] col-span-2"
                >
                  Emergency Contact: {customer.emergencyContactName || 'Family'} ({customer.emergencyContactPhone})
                </a>
              )}
            </div>
            <textarea
              rows={2}
              value={sosMessage}
              onChange={(e) => setSosMessage(e.target.value)}
              placeholder="Optional note for control room..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
            />
            <button
              type="button"
              disabled={sosBusy}
              onClick={handleTriggerSos}
              className="w-full h-11 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {sosBusy ? 'Sending Alert...' : 'Send Immediate SOS Alert to Admin'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
