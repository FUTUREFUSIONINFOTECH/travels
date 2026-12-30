import React from 'react';
import {Car, Phone, ShieldCheck, ArrowLeft, MapPin} from 'lucide-react';
import type {Booking} from '../types';
import {LiveRouteMap} from './LiveRouteMap';
import {formatMoney} from '../utils/geo';
import {BRAND} from '../branding';

interface SharedTrackViewProps {
  booking: Booking | undefined;
  trackId: string;
  onExitShareView: () => void;
}

export const SharedTrackView: React.FC<SharedTrackViewProps> = ({
  booking,
  trackId,
  onExitShareView,
}) => {
  if (!booking) {
    return (
      <div className="min-h-screen bg-[var(--tg-surface)] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center">
          <h1 className="font-display text-xl font-bold text-[#111B2B]">
            Trip {trackId} not found
          </h1>
          <p className="text-sm text-[#64748B] mt-2">
            This shared tracking link may have expired or the booking ID is invalid.
          </p>
          <button
            onClick={onExitShareView}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[var(--tg-accent)] text-white text-sm font-semibold cursor-pointer"
          >
            Open {BRAND.appName} App
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--tg-surface)] py-6 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onExitShareView}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {BRAND.appName} Platform</span>
          </button>
          <span className="font-mono text-xs text-[#64748B]">Shared Trip View</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-[var(--tg-primary)] text-white p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-blue-200">
                {booking.id} · {booking.tripType}
              </p>
              <h1 className="font-display text-xl font-bold mt-1">
                {booking.from} → {booking.to}
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Passenger: {booking.customerName} · {booking.date} · {booking.pickupTime}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block text-xs font-semibold px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-200">
                {booking.status}
              </span>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <LiveRouteMap booking={booking} heightClass="h-72" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-xs text-[#64748B] font-medium">Assigned Vehicle & Driver</p>
                <div className="flex items-center gap-2.5 mt-2">
                  <Car className="w-5 h-5 text-[var(--tg-accent)]" />
                  <div>
                    <p className="text-sm font-bold text-[#111B2B]">
                      {booking.vehicleName}
                    </p>
                    <p className="font-mono text-xs text-[#64748B]">
                      {booking.vehicleNumber} ({booking.vehicleId})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  {booking.driverPhotoUrl && (
                    <img
                      src={booking.driverPhotoUrl}
                      alt={booking.driverName}
                      className="w-7 h-7 rounded-full object-cover border border-slate-200"
                    />
                  )}
                  <p className="text-xs text-[#111B2B] font-medium">
                    Driver: {booking.driverName}
                  </p>
                </div>
                {booking.driverPhone && (
                  <p className="text-xs text-[#64748B] flex items-center gap-1 mt-1">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{booking.driverPhone}</span>
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-xs text-[#64748B] font-medium">Live Status & Route</p>
                <div className="flex items-start gap-2 mt-2">
                  <MapPin className="w-4 h-4 text-[#14845A] mt-0.5 shrink-0" />
                  <p className="text-sm font-semibold text-[#111B2B]">
                    {booking.currentLocation}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-[#64748B]">
                  <span>Distance ({booking.billableKm} km)</span>
                  <span className="font-mono font-bold text-[#111B2B] tabular-nums">
                    {formatMoney(booking.estimatedAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#14845A] bg-emerald-50 border border-emerald-200/70 rounded-xl px-4 py-3">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {booking.familySharingEnabled
                  ? 'Family location sharing is active. You are viewing live trip progress shared by the passenger.'
                  : 'Passenger has paused live sharing for this trip.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
