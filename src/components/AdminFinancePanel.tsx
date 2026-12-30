import React, {useMemo, useState} from 'react';
import {
  TrendingUp,
  Tag,
  Plus,
  Trash2,
  Star,
  Megaphone,
  Clock,
  XCircle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import type {
  AppNotification,
  Booking,
  CompanySettings,
  CouponOffer,
  RentalPackage,
} from '../types';
import {formatMoney} from '../utils/geo';
import {runOrQueueMutation} from '../utils/offlineSync';

interface AdminFinancePanelProps {
  bookings: Booking[];
  rentalPackages: RentalPackage[];
  coupons: CouponOffer[];
  notifications: AppNotification[];
  settings: CompanySettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const AdminFinancePanel: React.FC<AdminFinancePanelProps> = ({
  bookings,
  rentalPackages,
  coupons,
  notifications,
  settings,
  onRefresh,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);

  // New Rental Package form
  const [pkgLabel, setPkgLabel] = useState('');
  const [pkgHours, setPkgHours] = useState('6');
  const [pkgKm, setPkgKm] = useState('60');
  const [pkgSedan, setPkgSedan] = useState('1450');
  const [pkgSuv, setPkgSuv] = useState('2100');
  const [pkgVan, setPkgVan] = useState('3200');
  const [pkgExtraKm, setPkgExtraKm] = useState(String(settings.defaultExtraKmCharge || 14));
  const [pkgExtraHr, setPkgExtraHr] = useState(String(settings.defaultExtraHourCharge || 200));

  // New Coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnTitle, setCpnTitle] = useState('');
  const [cpnType, setCpnType] = useState<'Flat' | 'Percent'>('Flat');
  const [cpnVal, setCpnVal] = useState('150');
  const [cpnMin, setCpnMin] = useState('800');
  const [cpnMax, setCpnMax] = useState('300');

  // Broadcast notification form
  const [bcRole, setBcRole] = useState<'All' | 'Customer' | 'Driver'>('All');
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');

  const metrics = useMemo(() => {
    const activeOrDone = bookings.filter((b) => b.status !== 'Cancelled');
    const grossRevenue = activeOrDone.reduce((s, b) => s + (b.estimatedAmount || 0), 0);
    const commissionPct = settings.platformCommissionPercent ?? 15;
    const totalCommission = activeOrDone.reduce(
      (s, b) => s + (b.commissionAmount ?? Math.round((b.estimatedAmount * commissionPct) / 100)),
      0,
    );
    const onlineTotal = activeOrDone
      .filter((b) => b.paymentMethod === 'Online')
      .reduce((s, b) => s + b.estimatedAmount, 0);
    const cashTotal = activeOrDone
      .filter((b) => b.paymentMethod !== 'Online')
      .reduce((s, b) => s + b.estimatedAmount, 0);
    const paidTotal = activeOrDone
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((s, b) => s + b.estimatedAmount, 0);
    const cancelled = bookings.filter((b) => b.status === 'Cancelled');
    const rated = bookings.filter((b) => typeof b.rating === 'number');
    const avgRating =
      rated.length > 0
        ? (rated.reduce((s, b) => s + (b.rating || 0), 0) / rated.length).toFixed(1)
        : '—';
    return {
      grossRevenue,
      totalCommission,
      onlineTotal,
      cashTotal,
      paidTotal,
      commissionPct,
      cancelled,
      rated,
      avgRating,
    };
  }, [bookings, settings.platformCommissionPercent]);

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgLabel.trim()) return;
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: '/api/rental-packages',
        method: 'POST',
        body: {
          label: pkgLabel.trim(),
          hours: Number(pkgHours) || 2,
          kmLimit: Number(pkgKm) || 20,
          basePriceSedan: Number(pkgSedan) || 650,
          basePriceSuv: Number(pkgSuv) || 950,
          basePriceVan: Number(pkgVan) || 1450,
          extraKmCharge: Number(pkgExtraKm) || 14,
          extraHourCharge: Number(pkgExtraHr) || 200,
        },
        label: `Add rental package ${pkgLabel}`,
        role: 'Admin',
      });
      if (result.ok) {
        setPkgLabel('');
        await onRefresh();
        onToast(`Added rental package "${pkgLabel}".`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePackage = async (id: string, label: string) => {
    setBusy(true);
    try {
      await runOrQueueMutation({
        url: `/api/rental-packages/${id}`,
        method: 'DELETE',
        label: `Delete package ${label}`,
        role: 'Admin',
      });
      await onRefresh();
      onToast(`Removed package "${label}".`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpnCode.trim()) return;
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: '/api/coupons',
        method: 'POST',
        body: {
          code: cpnCode.trim().toUpperCase(),
          title: cpnTitle.trim() || cpnCode.trim().toUpperCase(),
          discountType: cpnType,
          discountValue: Number(cpnVal) || 100,
          minFare: Number(cpnMin) || 500,
          maxDiscount: Number(cpnMax) || Number(cpnVal) || 200,
        },
        label: `Create coupon ${cpnCode.toUpperCase()}`,
        role: 'Admin',
      });
      if (result.ok) {
        const code = cpnCode.trim().toUpperCase();
        setCpnCode('');
        setCpnTitle('');
        await onRefresh();
        onToast(`Coupon ${code} is now live.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCoupon = async (c: CouponOffer) => {
    setBusy(true);
    try {
      await runOrQueueMutation({
        url: `/api/coupons/${c.id}`,
        method: 'PATCH',
        body: {active: !c.active},
        label: `Toggle coupon ${c.code}`,
        role: 'Admin',
      });
      await onRefresh();
      onToast(`Coupon ${c.code} ${c.active ? 'paused' : 'activated'}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCoupon = async (id: string, code: string) => {
    setBusy(true);
    try {
      await runOrQueueMutation({
        url: `/api/coupons/${id}`,
        method: 'DELETE',
        label: `Delete coupon ${code}`,
        role: 'Admin',
      });
      await onRefresh();
      onToast(`Deleted coupon ${code}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcTitle.trim() || !bcMessage.trim()) return;
    setBusy(true);
    try {
      const result = await runOrQueueMutation({
        url: '/api/notifications/broadcast',
        method: 'POST',
        body: {
          role: bcRole,
          title: bcTitle.trim(),
          message: bcMessage.trim(),
        },
        label: `Broadcast notification to ${bcRole}`,
        role: 'Admin',
      });
      if (result.ok) {
        setBcTitle('');
        setBcMessage('');
        await onRefresh();
        onToast(`Notification sent to ${bcRole === 'All' ? 'Customers & Drivers' : bcRole + 's'}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Revenue & Commission KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] text-[#64748B]">
            <span>Gross Bookings</span>
            <TrendingUp className="w-3.5 h-3.5 text-[var(--tg-accent)]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#111B2B] tabular-nums mt-1">
            {formatMoney(metrics.grossRevenue)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">
            Paid: {formatMoney(metrics.paidTotal)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] text-[#64748B]">
            Commission ({metrics.commissionPct}%)
          </p>
          <p className="font-mono text-2xl font-bold text-[#14845A] tabular-nums mt-1">
            {formatMoney(metrics.totalCommission)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Platform share</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] text-[#64748B]">Online vs Cash</p>
          <p className="font-mono text-base font-bold text-[#111B2B] tabular-nums mt-1">
            {formatMoney(metrics.onlineTotal)} / {formatMoney(metrics.cashTotal)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">UPI/Card vs Cash trips</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] text-[#64748B]">Avg Rating / Cancelled</p>
          <p className="font-mono text-2xl font-bold text-[#111B2B] tabular-nums mt-1">
            {metrics.avgRating}★ <span className="text-sm text-[#DC2626]">/ {metrics.cancelled.length}</span>
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">{metrics.rated.length} reviews</p>
        </div>
      </div>

      {/* Rental Packages CRUD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#111B2B] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--tg-accent)]" />
            <span>Hourly Rental Packages ({rentalPackages.length})</span>
          </h3>
          <p className="text-xs text-[#64748B]">
            Configure 2h/20km, 4h/40km, 8h/80km packages along with extra KM and extra hour charges.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {rentalPackages.map((p) => (
            <div
              key={p.id}
              className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-[#111B2B]">{p.label}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {p.hours} Hours · {p.kmLimit} KM included
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePackage(p.id, p.label)}
                  className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                  title="Delete package"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums">
                <div className="bg-white rounded-lg p-1.5 border border-slate-200/70">
                  <span className="text-[9px] text-[#64748B] block font-sans">Sedan</span>
                  {formatMoney(p.basePriceSedan)}
                </div>
                <div className="bg-white rounded-lg p-1.5 border border-slate-200/70">
                  <span className="text-[9px] text-[#64748B] block font-sans">SUV</span>
                  {formatMoney(p.basePriceSuv)}
                </div>
                <div className="bg-white rounded-lg p-1.5 border border-slate-200/70">
                  <span className="text-[9px] text-[#64748B] block font-sans">Van</span>
                  {formatMoney(p.basePriceVan)}
                </div>
              </div>
              <p className="text-[11px] text-[#475569]">
                Extra: ₹{p.extraKmCharge}/km · ₹{p.extraHourCharge}/hr
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddPackage}
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t border-slate-100 items-end"
        >
          <input
            type="text"
            placeholder="Label (6h - 60km)"
            required
            value={pkgLabel}
            onChange={(e) => setPkgLabel(e.target.value)}
            className="col-span-2 h-9 px-2.5 rounded-lg border border-slate-200 text-xs"
          />
          <input
            type="number"
            placeholder="Hours"
            value={pkgHours}
            onChange={(e) => setPkgHours(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
          />
          <input
            type="number"
            placeholder="KM"
            value={pkgKm}
            onChange={(e) => setPkgKm(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
          />
          <input
            type="number"
            placeholder="Sedan ₹"
            value={pkgSedan}
            onChange={(e) => setPkgSedan(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
          />
          <input
            type="number"
            placeholder="SUV ₹"
            value={pkgSuv}
            onChange={(e) => setPkgSuv(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
          />
          <input
            type="number"
            placeholder="Van ₹"
            value={pkgVan}
            onChange={(e) => setPkgVan(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-9 px-3 rounded-lg bg-[var(--tg-accent)] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
          <div className="col-span-2 sm:col-span-4 lg:col-span-8 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
            <span>Extra KM ₹:</span>
            <input
              type="number"
              value={pkgExtraKm}
              onChange={(e) => setPkgExtraKm(e.target.value)}
              className="w-20 h-7 px-2 rounded border border-slate-200 font-mono text-xs text-[#111B2B]"
            />
            <span>Extra Hr ₹:</span>
            <input
              type="number"
              value={pkgExtraHr}
              onChange={(e) => setPkgExtraHr(e.target.value)}
              className="w-20 h-7 px-2 rounded border border-slate-200 font-mono text-xs text-[#111B2B]"
            />
          </div>
        </form>
      </div>

      {/* Coupons & Offers CRUD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#111B2B] flex items-center gap-2">
            <Tag className="w-4 h-4 text-[var(--tg-accent)]" />
            <span>Coupons &amp; Offers ({coupons.length})</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[var(--tg-accent)] bg-[var(--tg-accent-soft)] px-2 py-0.5 rounded">
                    {c.code}
                  </span>
                  <p className="text-xs font-semibold text-[#111B2B] mt-1">{c.title}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {c.discountType === 'Percent'
                      ? `${c.discountValue}% off (max ₹${c.maxDiscount})`
                      : `₹${c.discountValue} flat off`}{' '}
                    · Min ₹{c.minFare}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(c.id, c.code)}
                  className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                <span className="text-[#64748B]">Used {c.usageCount} times</span>
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c)}
                  className={`font-semibold cursor-pointer ${
                    c.active ? 'text-[#14845A]' : 'text-[#64748B]'
                  }`}
                >
                  {c.active ? 'Active' : 'Paused'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddCoupon}
          className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2 border-t border-slate-100"
        >
          <input
            type="text"
            placeholder="CODE (SAVE200)"
            required
            value={cpnCode}
            onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
            className="h-9 px-2.5 rounded-lg border border-slate-200 font-mono text-xs uppercase"
          />
          <input
            type="text"
            placeholder="Offer title"
            value={cpnTitle}
            onChange={(e) => setCpnTitle(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs"
          />
          <select
            value={cpnType}
            onChange={(e) => setCpnType(e.target.value as 'Flat' | 'Percent')}
            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
          >
            <option value="Flat">Flat ₹</option>
            <option value="Percent">Percent %</option>
          </select>
          <input
            type="number"
            placeholder="Value"
            value={cpnVal}
            onChange={(e) => setCpnVal(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 font-mono text-xs"
          />
          <input
            type="number"
            placeholder="Min Fare ₹"
            value={cpnMin}
            onChange={(e) => setCpnMin(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-9 px-3 rounded-lg bg-[var(--tg-accent)] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            + Create Coupon
          </button>
        </form>
      </div>

      {/* Feedback, Cancellations & Broadcast Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#111B2B] flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>Customer Feedback &amp; Ratings ({metrics.rated.length})</span>
          </h3>
          {metrics.rated.length === 0 ? (
            <p className="text-xs text-[#64748B]">No customer ratings submitted yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {metrics.rated.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#111B2B]">
                      {b.customerName} → {b.driverName}
                    </span>
                    <span className="font-mono font-bold text-amber-600">{b.rating}★</span>
                  </div>
                  <p className="text-[#475569]">{b.reviewComment || 'Great service!'}</p>
                  <p className="text-[10px] text-[#64748B]">
                    {b.id} · {b.from} → {b.to}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h4 className="text-xs font-bold text-[#111B2B] flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Cancellation Log ({metrics.cancelled.length})</span>
            </h4>
            {metrics.cancelled.length === 0 ? (
              <p className="text-xs text-[#64748B]">Zero cancelled bookings.</p>
            ) : (
              metrics.cancelled.slice(0, 5).map((b) => (
                <div key={b.id} className="text-xs bg-red-50/50 border border-red-100 rounded-lg px-3 py-2">
                  <span className="font-mono font-bold text-[#DC2626]">{b.id}</span>
                  <span className="text-[#475569]">
                    {' '}
                    · {b.cancelledBy || 'Customer'}: {b.cancelReason || 'No reason provided'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#111B2B] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[var(--tg-accent)]" />
            <span>Broadcast Notification</span>
          </h3>
          <form onSubmit={handleBroadcast} className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              {(['All', 'Customer', 'Driver'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setBcRole(r)}
                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                    bcRole === r
                      ? 'bg-[var(--tg-accent)] text-white'
                      : 'bg-slate-100 text-[#475569]'
                  }`}
                >
                  {r === 'All' ? 'All Users' : `${r}s`}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              placeholder="Announcement title"
              value={bcTitle}
              onChange={(e) => setBcTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              required
              placeholder="Offer, safety reminder, or fleet alert..."
              value={bcMessage}
              onChange={(e) => setBcMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full h-9 rounded-lg bg-[var(--tg-primary)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Announcement</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 space-y-1.5 max-h-40 overflow-y-auto">
            {notifications.slice(0, 5).map((n) => (
              <div key={n.id} className="text-[11px] flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#14845A] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="font-semibold text-[#111B2B]">[{n.role}] {n.title}</span>
                  <p className="text-[#64748B] truncate">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
