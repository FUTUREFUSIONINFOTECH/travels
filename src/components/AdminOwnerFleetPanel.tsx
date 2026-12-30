import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  XCircle,
  Building2,
  ClipboardCheck,
  CarFront,
  Phone,
  Mail,
  MapPin,
  FileCheck2,
  IndianRupee,
  X,
} from 'lucide-react';
import type {
  Booking,
  OwnerPayoutRecord,
  OwnerRequestStatus,
  OwnerVehicleRequest,
} from '../types';
import {formatMoney} from '../utils/geo';
import {runOrQueueMutation} from '../utils/offlineSync';

interface AdminOwnerFleetPanelProps {
  ownerRequests: OwnerVehicleRequest[];
  ownerPayouts: OwnerPayoutRecord[];
  bookings: Booking[];
  officeAddressDefault: string;
  compact?: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

const requestBadge = (status: OwnerRequestStatus) => {
  switch (status) {
    case 'Pending Review':
      return 'bg-amber-50 text-[#C77B19] border-amber-200';
    case 'Bring to Office':
      return 'bg-blue-50 text-[var(--tg-accent)] border-blue-200';
    case 'Inspector Coming':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Accepted':
      return 'bg-emerald-50 text-[#14845A] border-emerald-200';
    default:
      return 'bg-red-50 text-[#DC2626] border-red-200';
  }
};

export const AdminOwnerFleetPanel: React.FC<AdminOwnerFleetPanelProps> = ({
  ownerRequests,
  ownerPayouts,
  bookings,
  officeAddressDefault,
  compact = false,
  onRefresh,
  onToast,
}) => {
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Accepted' | 'Rejected'>('All');
  const [activeRequest, setActiveRequest] = useState<OwnerVehicleRequest | null>(null);
  const [responseAction, setResponseAction] = useState<
    'Bring to Office' | 'Inspector Coming' | 'Accepted' | 'Rejected'
  >('Bring to Office');
  const [inspectionDate, setInspectionDate] = useState('');
  const [officeAddress, setOfficeAddress] = useState(officeAddressDefault);
  const [inspectorName, setInspectorName] = useState('Karthik S.');
  const [inspectorPhone, setInspectorPhone] = useState('+91 98421 00211');
  const [agreedRent, setAgreedRent] = useState('');
  const [pricePerKm, setPricePerKm] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const [conditionNotes, setConditionNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Payout modal
  const [payoutTarget, setPayoutTarget] = useState<OwnerVehicleRequest | null>(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutMonth, setPayoutMonth] = useState(
    new Date().toLocaleDateString('en-IN', {month: 'short', year: 'numeric'}),
  );
  const [payoutMode, setPayoutMode] = useState<'Bank Transfer' | 'UPI' | 'Cash'>('Bank Transfer');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutNote, setPayoutNote] = useState('');

  const filteredRequests = useMemo(() => {
    if (filter === 'All') return ownerRequests;
    if (filter === 'Pending') {
      return ownerRequests.filter(
        (r) =>
          r.status === 'Pending Review' ||
          r.status === 'Bring to Office' ||
          r.status === 'Inspector Coming',
      );
    }
    return ownerRequests.filter((r) => r.status === filter);
  }, [ownerRequests, filter]);

  const attachedVehicles = useMemo(
    () => ownerRequests.filter((r) => r.status === 'Accepted'),
    [ownerRequests],
  );

  const summary = useMemo(() => {
    const pendingCount = ownerRequests.filter(
      (r) =>
        r.status === 'Pending Review' ||
        r.status === 'Bring to Office' ||
        r.status === 'Inspector Coming',
    ).length;
    const totalAgreedMonthly = attachedVehicles.reduce(
      (sum, r) => sum + (r.agreedMonthlyRent || r.expectedMonthlyRent),
      0,
    );
    const totalPaid = attachedVehicles.reduce((sum, r) => sum + (r.totalPaidToOwner || 0), 0);
    const pendingBalance = Math.max(0, totalAgreedMonthly - totalPaid);
    return {
      pendingCount,
      attachedCount: attachedVehicles.length,
      totalAgreedMonthly,
      totalPaid,
      pendingBalance,
    };
  }, [ownerRequests, attachedVehicles]);

  const openRespondModal = (
    req: OwnerVehicleRequest,
    action: 'Bring to Office' | 'Inspector Coming' | 'Accepted' | 'Rejected',
  ) => {
    setActiveRequest(req);
    setResponseAction(action);
    setOfficeAddress(req.officeAddress || officeAddressDefault);
    setInspectionDate(req.inspectionDate || '');
    setInspectorName(req.inspectorName || 'Karthik S.');
    setInspectorPhone(req.inspectorPhone || '+91 98421 00211');
    setAgreedRent(String(req.agreedMonthlyRent || req.expectedMonthlyRent));
    setPricePerKm('');
    setAdminMessage(req.adminMessage || '');
    setConditionNotes(req.conditionNotes || '');
    setErrorMsg(null);
  };

  const handleRespondSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/owner-requests/${activeRequest.id}/respond`,
        method: 'POST',
        body: {
          status: responseAction,
          adminMessage: adminMessage.trim() || undefined,
          inspectionDate: inspectionDate.trim() || undefined,
          officeAddress: officeAddress.trim() || undefined,
          inspectorName: inspectorName.trim() || undefined,
          inspectorPhone: inspectorPhone.trim() || undefined,
          conditionNotes: conditionNotes.trim() || undefined,
          agreedMonthlyRent:
            responseAction === 'Accepted'
              ? Number(agreedRent) || activeRequest.expectedMonthlyRent
              : undefined,
          pricePerKm: responseAction === 'Accepted' && pricePerKm ? Number(pricePerKm) : undefined,
          documentsVerified: responseAction === 'Accepted',
        },
        label: `Respond ${responseAction} for ${activeRequest.id}`,
        role: 'Admin',
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Failed to save response.');
        return;
      }
      setActiveRequest(null);
      await onRefresh();
      onToast(
        responseAction === 'Accepted'
          ? `${activeRequest.vehicleName} approved and added to live fleet!`
          : `Response "${responseAction}" sent to ${activeRequest.ownerName}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutTarget) return;
    const amt = Number(payoutAmount);
    if (!amt || amt <= 0) {
      setErrorMsg('Enter a valid payout amount.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await runOrQueueMutation({
        url: `/api/owner-requests/${payoutTarget.id}/payout`,
        method: 'POST',
        body: {
          amount: amt,
          monthLabel: payoutMonth.trim() || 'Monthly Rent',
          paymentMode: payoutMode,
          reference: payoutRef.trim() || undefined,
          note: payoutNote.trim() || undefined,
        },
        label: `Owner payout ${formatMoney(amt)} (${payoutTarget.id})`,
        role: 'Admin',
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Failed to record payout.');
        return;
      }
      setPayoutTarget(null);
      setPayoutAmount('');
      setPayoutRef('');
      setPayoutNote('');
      await onRefresh();
      onToast(`Recorded ${formatMoney(amt)} payout to ${payoutTarget.ownerName}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* KPI Summary Strip */}
      <div className={`grid grid-cols-2 ${compact ? 'gap-2.5' : 'lg:grid-cols-4 gap-3'}`}>
        <div className={`bg-white border border-slate-200 rounded-2xl min-w-0 ${compact ? 'p-3' : 'p-4'}`}>
          <p className="text-[11px] font-medium text-[#64748B] truncate">Pending Requests</p>
          <p
            className={`font-mono font-bold text-[#C77B19] tabular-nums mt-1 ${
              compact ? 'text-xl' : 'text-2xl'
            }`}
          >
            {summary.pendingCount}
          </p>
        </div>
        <div className={`bg-white border border-slate-200 rounded-2xl min-w-0 ${compact ? 'p-3' : 'p-4'}`}>
          <p className="text-[11px] font-medium text-[#64748B] truncate">Attached Vehicles</p>
          <p
            className={`font-mono font-bold text-[var(--tg-accent)] tabular-nums mt-1 ${
              compact ? 'text-xl' : 'text-2xl'
            }`}
          >
            {summary.attachedCount}
          </p>
        </div>
        <div className={`bg-white border border-slate-200 rounded-2xl min-w-0 ${compact ? 'p-3' : 'p-4'}`}>
          <p className="text-[11px] font-medium text-[#64748B] truncate">Paid to Owners</p>
          <p
            className={`font-mono font-bold text-[#14845A] tabular-nums mt-1 truncate ${
              compact ? 'text-lg' : 'text-2xl'
            }`}
          >
            {formatMoney(summary.totalPaid)}
          </p>
        </div>
        <div className={`bg-white border border-slate-200 rounded-2xl min-w-0 ${compact ? 'p-3' : 'p-4'}`}>
          <p className="text-[11px] font-medium text-[#64748B] truncate">Pending Rent</p>
          <p
            className={`font-mono font-bold text-[#111B2B] tabular-nums mt-1 truncate ${
              compact ? 'text-lg' : 'text-2xl'
            }`}
          >
            {formatMoney(summary.pendingBalance)}
          </p>
        </div>
      </div>

      {/* Incoming Vehicle Rental Requests */}
      <div
        className={`bg-white border border-slate-200 rounded-2xl ${
          compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
        }`}
      >
        <div
          className={`flex ${
            compact
              ? 'flex-col items-stretch gap-2.5'
              : 'flex-wrap items-center justify-between gap-3'
          }`}
        >
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[#111B2B]">
              Vehicle Rental Requests ({ownerRequests.length})
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Review submitted owner vehicles, schedule inspection, and attach approved vehicles to the fleet.
            </p>
          </div>
          <div
            className={
              compact
                ? 'grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl'
                : 'flex items-center gap-1 p-1 bg-slate-100 rounded-xl'
            }
          >
            {(['All', 'Pending', 'Accepted', 'Rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap text-center ${
                  compact ? 'px-1' : 'px-3'
                } ${filter === tab ? 'bg-white text-[#111B2B] shadow-xs' : 'text-[#64748B]'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-[#64748B]">
            No owner vehicle requests in this category.
          </div>
        ) : (
          <div
            className={`grid ${
              compact ? 'grid-cols-1 gap-3' : 'grid-cols-1 xl:grid-cols-2 gap-4'
            }`}
          >
            {filteredRequests.map((req) => {
              const docList = [
                {key: 'RC Book', ok: req.documents.rcBook},
                {key: 'Insurance', ok: req.documents.insurance},
                {key: 'Permit', ok: req.documents.permit},
                {key: 'FC', ok: req.documents.fitnessCert},
                {key: 'PUC', ok: req.documents.puc},
              ];
              return (
                <div
                  key={req.id}
                  className={`border border-slate-200 rounded-2xl bg-slate-50/40 min-w-0 overflow-hidden ${
                    compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={req.photoUrl}
                      alt={req.vehicleName}
                      referrerPolicy="no-referrer"
                      className={`rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0 ${
                        compact ? 'w-16 h-14' : 'w-24 h-20'
                      }`}
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[var(--tg-accent)] break-all">
                          {req.id} · {req.registrationNumber}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${requestBadge(req.status)}`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <h4 className="font-display text-sm font-bold text-[#111B2B] break-words">
                        {req.vehicleName} ({req.year}) · {req.vehicleType}
                      </h4>
                      <p className="text-[11px] text-[#64748B] break-words">
                        {req.seats} seats · {req.fuelType} · {req.city} · Expected{' '}
                        <span className="font-mono font-semibold text-[#111B2B]">
                          {formatMoney(req.expectedMonthlyRent)}/mo
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#475569]">
                        <span className="font-semibold">{req.ownerName}</span>
                        <a
                          href={`tel:${req.ownerPhone}`}
                          className="inline-flex items-center gap-1 text-[var(--tg-accent)] hover:underline"
                        >
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{req.ownerPhone}</span>
                        </a>
                        {req.ownerEmail && (
                          <span className="inline-flex items-center gap-1 break-all min-w-0">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span className="truncate">{req.ownerEmail}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#475569] bg-white border border-slate-200/80 rounded-xl px-3 py-2 break-words">
                    &ldquo;{req.queryMessage}&rdquo;
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {docList.map((d) => (
                      <span
                        key={d.key}
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          d.ok
                            ? 'bg-emerald-50 text-[#14845A] border-emerald-200'
                            : 'bg-slate-100 text-[#64748B] border-slate-200'
                        }`}
                      >
                        <FileCheck2 className="w-3 h-3 shrink-0" />
                        <span>{d.key}</span>
                      </span>
                    ))}
                  </div>

                  {(req.inspectionDate || req.adminMessage || req.attachedVehicleId) && (
                    <div className="text-[11px] text-[#475569] bg-blue-50/60 border border-blue-100 rounded-xl px-3 py-2 space-y-0.5 break-words">
                      {req.attachedVehicleId && (
                        <p className="font-semibold text-[#14845A]">
                          Attached as {req.attachedVehicleId} · Agreed Rent:{' '}
                          {formatMoney(req.agreedMonthlyRent || req.expectedMonthlyRent)}/month
                        </p>
                      )}
                      {req.inspectionDate && (
                        <p className="inline-flex items-start gap-1 font-medium text-[#111B2B]">
                          <MapPin className="w-3 h-3 text-[var(--tg-accent)] shrink-0 mt-0.5" />
                          <span>
                            Schedule: {req.inspectionDate}
                            {req.inspectorName ? ` · Inspector: ${req.inspectorName}` : ''}
                          </span>
                        </p>
                      )}
                      {req.adminMessage && <p>{req.adminMessage}</p>}
                    </div>
                  )}

                  <div
                    className={
                      compact
                        ? 'grid grid-cols-2 gap-1.5 pt-1'
                        : 'flex flex-wrap items-center gap-2 pt-1'
                    }
                  >
                    {req.status !== 'Accepted' && req.status !== 'Rejected' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openRespondModal(req, 'Bring to Office')}
                          className={`px-2.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-300 text-[#111B2B] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap`}
                        >
                          <Building2 className="w-3.5 h-3.5 text-[var(--tg-accent)] shrink-0" />
                          <span>Bring to Office</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openRespondModal(req, 'Inspector Coming')}
                          className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-[#111B2B] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>Send Inspector</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openRespondModal(req, 'Accepted')}
                          className="px-2.5 py-2 rounded-lg bg-[#14845A] hover:bg-[#0F6E4A] text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openRespondModal(req, 'Rejected')}
                          className="px-2.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-[#DC2626] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                    {req.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayoutTarget(req);
                          const agreed = req.agreedMonthlyRent || req.expectedMonthlyRent;
                          const rem = Math.max(0, agreed - (req.totalPaidToOwner || 0));
                          setPayoutAmount(String(rem > 0 ? rem : agreed));
                          setErrorMsg(null);
                        }}
                        className={`px-3 py-2 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                          compact ? 'col-span-2' : ''
                        }`}
                      >
                        <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                        <span>Record Monthly Payout</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Attached Owner Vehicles Tracker & Payout Ledger */}
      <div
        className={`bg-white border border-slate-200 rounded-2xl ${
          compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
        }`}
      >
        <div>
          <h3 className="font-display text-base font-bold text-[#111B2B] flex items-center gap-2">
            <CarFront className="w-4 h-4 text-[var(--tg-accent)] shrink-0" />
            <span>Attached Owner Vehicles &amp; Rent Ledger</span>
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Track live trips completed, agreed monthly rental, paid amounts, and pending balance.
          </p>
        </div>

        {attachedVehicles.length === 0 ? (
          <p className="text-xs text-[#64748B]">No owner vehicles attached yet.</p>
        ) : compact ? (
          <div className="space-y-2.5">
            {attachedVehicles.map((req) => {
              const agreed = req.agreedMonthlyRent || req.expectedMonthlyRent;
              const paid = req.totalPaidToOwner || 0;
              const pending = Math.max(0, agreed - paid);
              const tripCount = req.attachedVehicleId
                ? bookings.filter((b) => b.vehicleId === req.attachedVehicleId).length
                : 0;
              return (
                <div
                  key={req.id}
                  className="border border-slate-200 rounded-xl p-3 bg-slate-50/40 space-y-2.5 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                        {req.attachedVehicleId || '—'}
                      </p>
                      <p className="text-xs font-bold text-[#111B2B] truncate">{req.vehicleName}</p>
                      <p className="text-[11px] text-[#475569] truncate">
                        {req.ownerName} · <span className="font-mono">{req.ownerPhone}</span>
                      </p>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-[#475569] bg-white border border-slate-200 px-2 py-0.5 rounded-lg shrink-0">
                      {tripCount} trips
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums">
                    <div className="bg-white border border-slate-200/80 rounded-lg p-1.5 min-w-0">
                      <span className="block font-sans text-[9px] text-[#64748B]">Agreed</span>
                      <span className="font-semibold text-[#111B2B] truncate block">
                        {formatMoney(agreed)}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200/80 rounded-lg p-1.5 min-w-0">
                      <span className="block font-sans text-[9px] text-[#64748B]">Paid</span>
                      <span className="font-semibold text-[#14845A] truncate block">
                        {formatMoney(paid)}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200/80 rounded-lg p-1.5 min-w-0">
                      <span className="block font-sans text-[9px] text-[#64748B]">Pending</span>
                      <span className="font-semibold text-[#C77B19] truncate block">
                        {formatMoney(pending)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPayoutTarget(req);
                      setPayoutAmount(String(pending > 0 ? pending : agreed));
                      setErrorMsg(null);
                    }}
                    className="w-full h-9 rounded-lg bg-[var(--tg-accent)] text-white text-xs font-semibold cursor-pointer"
                  >
                    Pay Rent
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#64748B]">
                  <th className="py-2 pr-3 font-semibold">Vehicle ID</th>
                  <th className="py-2 pr-3 font-semibold">Owner</th>
                  <th className="py-2 pr-3 font-semibold text-right">Trips Done</th>
                  <th className="py-2 pr-3 font-semibold text-right">Agreed / Mo</th>
                  <th className="py-2 pr-3 font-semibold text-right">Paid</th>
                  <th className="py-2 pr-3 font-semibold text-right">Pending</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attachedVehicles.map((req) => {
                  const agreed = req.agreedMonthlyRent || req.expectedMonthlyRent;
                  const paid = req.totalPaidToOwner || 0;
                  const pending = Math.max(0, agreed - paid);
                  const tripCount = req.attachedVehicleId
                    ? bookings.filter((b) => b.vehicleId === req.attachedVehicleId).length
                    : 0;
                  return (
                    <tr key={req.id} className="h-12">
                      <td className="pr-3">
                        <p className="font-mono font-bold text-[var(--tg-accent)]">
                          {req.attachedVehicleId || '—'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{req.vehicleName}</p>
                      </td>
                      <td className="pr-3">
                        <p className="font-semibold text-[#111B2B]">{req.ownerName}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">{req.ownerPhone}</p>
                      </td>
                      <td className="pr-3 text-right font-mono font-bold tabular-nums">
                        {tripCount}
                      </td>
                      <td className="pr-3 text-right font-mono font-semibold tabular-nums">
                        {formatMoney(agreed)}
                      </td>
                      <td className="pr-3 text-right font-mono font-semibold text-[#14845A] tabular-nums">
                        {formatMoney(paid)}
                      </td>
                      <td className="pr-3 text-right font-mono font-semibold text-[#C77B19] tabular-nums">
                        {formatMoney(pending)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setPayoutTarget(req);
                            setPayoutAmount(String(pending > 0 ? pending : agreed));
                            setErrorMsg(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[var(--tg-accent)] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Pay Rent
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {ownerPayouts.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h4 className="text-xs font-bold text-[#111B2B]">Recent Owner Payout History</h4>
            <div className="space-y-1.5">
              {ownerPayouts.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className={`flex gap-2 text-xs bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 min-w-0 ${
                    compact
                      ? 'flex-col items-start'
                      : 'flex-wrap items-center justify-between'
                  }`}
                >
                  <div className="min-w-0 break-words">
                    <span className="font-mono font-bold text-[#111B2B]">{p.id}</span>
                    <span className="text-[#475569]">
                      {' '}
                      · {p.ownerName} ({p.vehicleId || p.requestId}) · {p.monthLabel} ·{' '}
                      {p.paymentMode} ({p.reference})
                    </span>
                  </div>
                  <div
                    className={`flex items-center justify-between gap-3 ${
                      compact ? 'w-full' : 'shrink-0'
                    }`}
                  >
                    <span className="text-[11px] text-[#64748B]">{p.paidAt}</span>
                    <span className="font-mono font-bold text-[#14845A] tabular-nums">
                      {formatMoney(p.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Response Modal */}
      {activeRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRespondSubmit}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                  {activeRequest.id} · {responseAction}
                </p>
                <h3 className="font-display text-base font-bold text-[#111B2B] break-words">
                  {activeRequest.vehicleName} ({activeRequest.registrationNumber})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRequest(null)}
                className="p-1 text-[#64748B] hover:text-[#111B2B] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {responseAction === 'Bring to Office' && (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                    Office Address
                  </label>
                  <input
                    type="text"
                    required
                    value={officeAddress}
                    onChange={(e) => setOfficeAddress(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                    Preferred Drop-in Date &amp; Time
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tomorrow 11:00 AM"
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </>
            )}

            {responseAction === 'Inspector Coming' && (
              <>
                <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  <div>
                    <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                      Inspector Name
                    </label>
                    <input
                      type="text"
                      required
                      value={inspectorName}
                      onChange={(e) => setInspectorName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                      Inspector Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={inspectorPhone}
                      onChange={(e) => setInspectorPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                    Visit Date &amp; Time
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 12 Jan 2027, 3:00 PM"
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </>
            )}

            {responseAction === 'Accepted' && (
              <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                    Agreed Monthly Rent (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={5000}
                    value={agreedRent}
                    onChange={(e) => setAgreedRent(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                    Customer Rate / km (Optional)
                  </label>
                  <input
                    type="number"
                    min={8}
                    placeholder="Auto by type"
                    value={pricePerKm}
                    onChange={(e) => setPricePerKm(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                Message to Vehicle Owner
              </label>
              <textarea
                rows={3}
                value={adminMessage}
                onChange={(e) => setAdminMessage(e.target.value)}
                placeholder={
                  responseAction === 'Rejected'
                    ? 'Explain reason for rejection...'
                    : 'Instructions for owner (e.g. bring original RC & insurance)...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#DC2626]">{errorMsg}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveRequest(null)}
                className="h-10 px-4 rounded-xl bg-slate-100 text-xs font-semibold text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`h-10 px-4 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                  responseAction === 'Rejected'
                    ? 'bg-[#DC2626] hover:bg-red-700'
                    : responseAction === 'Accepted'
                      ? 'bg-[#14845A] hover:bg-[#0F6E4A]'
                      : 'bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)]'
                }`}
              >
                {busy ? 'Sending...' : `Confirm ${responseAction}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Monthly Payout Modal */}
      {payoutTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handlePayoutSubmit}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[var(--tg-accent)]">
                  Record Owner Rent Payout
                </p>
                <h3 className="font-display text-base font-bold text-[#111B2B] break-words">
                  {payoutTarget.ownerName} · {payoutTarget.attachedVehicleId || payoutTarget.vehicleName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayoutTarget(null)}
                className="p-1 text-[#64748B] hover:text-[#111B2B] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <div>
                <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                  Month Label
                </label>
                <input
                  type="text"
                  required
                  value={payoutMonth}
                  onChange={(e) => setPayoutMonth(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <div>
                <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                  Payment Mode
                </label>
                <select
                  value={payoutMode}
                  onChange={(e) =>
                    setPayoutMode(e.target.value as 'Bank Transfer' | 'UPI' | 'Cash')
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                  UTR / Reference
                </label>
                <input
                  type="text"
                  placeholder="Auto-generated if blank"
                  value={payoutRef}
                  onChange={(e) => setPayoutRef(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Monthly lease settlement"
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#DC2626]">{errorMsg}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPayoutTarget(null)}
                className="h-10 px-4 rounded-xl bg-slate-100 text-xs font-semibold text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-10 px-4 rounded-xl bg-[#14845A] hover:bg-[#0F6E4A] text-white text-xs font-semibold cursor-pointer"
              >
                {busy ? 'Saving...' : 'Confirm Payout'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
