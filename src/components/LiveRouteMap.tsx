import React, {useMemo, useState} from 'react';
import {Navigation, MapPin, ZoomIn, ZoomOut, RotateCcw, Phone, Car} from 'lucide-react';
import type {Booking, Driver, Vehicle} from '../types';
import {calculateRouteEstimate, KNOWN_LOCATIONS} from '../utils/geo';

interface LiveRouteMapProps {
  booking?: Booking | null;
  fromFallback?: string;
  toFallback?: string;
  overrideCoords?: {
    fromLat?: number;
    fromLng?: number;
    toLat?: number;
    toLng?: number;
  };
  overrideDistanceKm?: number;
  overrideEtaMinutes?: number;
  fleetMode?: boolean;
  vehicles?: Vehicle[];
  bookings?: Booking[];
  drivers?: Driver[];
  selectedVehicleId?: string;
  onSelectVehicle?: (vehicleId: string) => void;
  heightClass?: string;
}

const MAJOR_CITIES = new Set([
  'Sivakasi',
  'Madurai',
  'Trichy',
  'Chennai',
  'Coimbatore',
  'Tirunelveli',
  'Rameshwaram',
  'Kanyakumari',
  'Salem',
  'Kodaikanal',
  'Bengaluru',
  'Kochi',
]);

const HIGHWAYS: Array<{code: string; path: string; labelX: number; labelY: number}> = [
  {
    code: 'NH-44',
    path: 'M 36 8 Q 41 24 46 39 T 42 62 T 37 78 T 35 92',
    labelX: 43,
    labelY: 50,
  },
  {
    code: 'NH-38',
    path: 'M 86 14 Q 76 26 67 36 T 55 50 T 46 61 T 38 69',
    labelX: 66,
    labelY: 36,
  },
  {
    code: 'NH-85',
    path: 'M 14 62 Q 30 58 46 61 T 69 72',
    labelX: 58,
    labelY: 66,
  },
  {
    code: 'NH-48',
    path: 'M 36 16 Q 60 15 86 14',
    labelX: 61,
    labelY: 14,
  },
];

const statusDotColor = (status: Vehicle['status']) => {
  switch (status) {
    case 'On Trip':
      return '#059669';
    case 'Assigned':
      return '#2563EB';
    case 'Maintenance':
      return '#D97706';
    default:
      return '#475569';
  }
};

export const LiveRouteMap: React.FC<LiveRouteMapProps> = ({
  booking,
  fromFallback = 'Sivakasi',
  toFallback = 'Madurai Airport',
  overrideCoords,
  overrideDistanceKm,
  overrideEtaMinutes,
  fleetMode = false,
  vehicles = [],
  bookings = [],
  drivers = [],
  selectedVehicleId,
  onSelectVehicle,
  heightClass = 'h-72',
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{x: number; y: number}>({x: 0, y: 0});
  const [statusFilter, setStatusFilter] = useState<'All' | Vehicle['status']>('All');

  const fromName = booking?.from || fromFallback;
  const toName = booking?.to || toFallback;
  const route = calculateRouteEstimate(fromName, toName, booking ? undefined : overrideCoords);
  const displayDistanceKm = booking?.distanceKm ?? overrideDistanceKm ?? route.distanceKm;
  const displayEtaMinutes =
    overrideEtaMinutes ?? Math.max(20, Math.round((displayDistanceKm / 52) * 60));

  const progress = booking
    ? booking.status === 'Completed'
      ? 100
      : booking.status === 'On Trip'
        ? Math.max(8, booking.liveProgress)
        : 0
    : 0;

  const cx = (route.fromPoint.x + route.toPoint.x) / 2 + (route.fromPoint.y - route.toPoint.y) * 0.14;
  const cy = (route.fromPoint.y + route.toPoint.y) / 2 - (route.toPoint.x - route.fromPoint.x) * 0.14;

  const t = progress / 100;
  const vx =
    (1 - t) * (1 - t) * route.fromPoint.x +
    2 * (1 - t) * t * cx +
    t * t * route.toPoint.x;
  const vy =
    (1 - t) * (1 - t) * route.fromPoint.y +
    2 * (1 - t) * t * cy +
    t * t * route.toPoint.y;

  const dx = 2 * (1 - t) * (cx - route.fromPoint.x) + 2 * t * (route.toPoint.x - cx);
  const dy = 2 * (1 - t) * (cy - route.fromPoint.y) + 2 * t * (route.toPoint.y - cy);
  const headingDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const isLive = booking?.status === 'On Trip';

  const visibleCities = useMemo(
    () => KNOWN_LOCATIONS.filter((c) => MAJOR_CITIES.has(c.name)),
    [],
  );

  const fleetPositions = useMemo(() => {
    const filtered =
      statusFilter === 'All' ? vehicles : vehicles.filter((v) => v.status === statusFilter);
    return filtered.map((v, idx) => {
      const activeTrip = bookings.find(
        (b) =>
          b.vehicleId === v.id &&
          (b.status === 'On Trip' || b.status === 'Confirmed' || b.status === 'Waiting Driver'),
      );
      const r = activeTrip ? calculateRouteEstimate(activeTrip.from, activeTrip.to) : null;
      const tVal = activeTrip
        ? activeTrip.status === 'On Trip'
          ? Math.max(10, Math.min(92, activeTrip.liveProgress || 35)) / 100
          : 0.08
        : 0;
      const cpx = r ? (r.fromPoint.x + r.toPoint.x) / 2 + (r.fromPoint.y - r.toPoint.y) * 0.14 : 0;
      const cpy = r ? (r.fromPoint.y + r.toPoint.y) / 2 - (r.toPoint.x - r.fromPoint.x) * 0.14 : 0;

      const idleAnchors = [
        {x: 38, y: 69}, // Sivakasi yard
        {x: 47, y: 60}, // Madurai hub
        {x: 56, y: 47}, // Trichy bay
        {x: 28, y: 44}, // Coimbatore
        {x: 40, y: 80}, // Tirunelveli
        {x: 78, y: 18}, // Chennai
      ];
      const anchor = idleAnchors[idx % idleAnchors.length];
      const px = r
        ? (1 - tVal) * (1 - tVal) * r.fromPoint.x +
          2 * (1 - tVal) * tVal * cpx +
          tVal * tVal * r.toPoint.x
        : anchor.x + ((idx % 3) - 1) * 4;
      const py = r
        ? (1 - tVal) * (1 - tVal) * r.fromPoint.y +
          2 * (1 - tVal) * tVal * cpy +
          tVal * tVal * r.toPoint.y
        : anchor.y + Math.floor(idx / 3) * 4;

      const driver =
        drivers.find((d) => d.id === activeTrip?.driverId) ||
        drivers.find((d) => d.assignedVehicleId === v.id);

      return {vehicle: v, activeTrip, driver, route: r, cpx, cpy, px, py};
    });
  }, [vehicles, bookings, drivers, statusFilter]);

  const selectedEntry = fleetPositions.find((p) => p.vehicle.id === selectedVehicleId) || fleetPositions[0];

  const vbSize = 100 / zoom;
  const vbX = Math.max(0, Math.min(100 - vbSize, 50 - vbSize / 2 + pan.x));
  const vbY = Math.max(0, Math.min(100 - vbSize, 50 - vbSize / 2 + pan.y));

  const handleZoomIn = () => setZoom((z) => Math.min(2.0, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))));
  const handleReset = () => {
    setZoom(1);
    setPan({x: 0, y: 0});
    setStatusFilter('All');
  };

  return (
    <div className="space-y-2.5">
      {fleetMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', 'On Trip', 'Assigned', 'Available', 'Maintenance'] as const).map((st) => {
              const count =
                st === 'All'
                  ? vehicles.length
                  : vehicles.filter((v) => v.status === st).length;
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#111B2B] shadow-xs'
                      : 'text-[#64748B] hover:text-[#111B2B]'
                  }`}
                >
                  {st} <span className="font-mono tabular-nums opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" /> On Trip
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Assigned
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#475569]" /> Available
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Service
            </span>
          </div>
        </div>
      )}

      <div
        className={`relative w-full ${heightClass} bg-[#DCE9F5] overflow-hidden rounded-xl border border-slate-300/80 select-none`}
      >
        <svg
          viewBox={`${vbX} ${vbY} ${vbSize} ${vbSize}`}
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full block"
          aria-label="Interactive live fleet operations map"
        >
          <defs>
            <pattern id="tgGrid" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#C5D7EA" strokeWidth="0.22" />
            </pattern>
            <linearGradient id="landGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#EEF2F6" />
            </linearGradient>
            <filter id="pinShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0.6" stdDeviation="0.55" floodColor="#0F172A" floodOpacity="0.28" />
            </filter>
          </defs>

          {/* Sea / Bay of Bengal + Arabian Sea background */}
          <rect width="100" height="100" fill="url(#tgGrid)" />

          {/* Stylized South India Landmass silhouette for clear cartographic grounding */}
          <path
            d="M 0 0 L 92 0 L 89 14 L 84 26 L 82 40 L 80 54 L 74 64 L 68 72 L 58 76 L 52 84 L 44 92 L 35 96 L 26 91 L 19 80 L 13 67 L 8 52 L 3 34 L 0 18 Z"
            fill="url(#landGrad)"
            stroke="#CBD5E1"
            strokeWidth="0.6"
          />

          {/* Subtle green reserve / hill belt (Western Ghats, Kodaikanal, Munnar, Ooty) */}
          <ellipse cx="21" cy="54" rx="7" ry="16" fill="#DCFCE7" opacity="0.55" transform="rotate(-18 21 54)" />
          <ellipse cx="19" cy="34" rx="5.5" ry="6" fill="#DCFCE7" opacity="0.5" />

          {/* Highway Corridors (casing + inner road) */}
          {HIGHWAYS.map((hw) => (
            <g key={hw.code}>
              <path
                d={hw.path}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d={hw.path}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <g transform={`translate(${hw.labelX}, ${hw.labelY})`}>
                <rect x="-3.4" y="-1.7" width="6.8" height="3.1" rx="0.8" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.25" />
                <text
                  x="0"
                  y="0.55"
                  textAnchor="middle"
                  fontSize="1.65"
                  fill="#92400E"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {hw.code}
                </text>
              </g>
            </g>
          ))}

          {/* Water region labels */}
          <text x="88" y="48" fontSize="2.2" fill="#64748B" opacity="0.55" fontStyle="italic" textAnchor="end" fontFamily="DM Sans, sans-serif">
            Bay of Bengal
          </text>
          <text x="5" y="88" fontSize="2" fill="#64748B" opacity="0.55" fontStyle="italic" fontFamily="DM Sans, sans-serif">
            Indian Ocean
          </text>

          {/* City Hubs */}
          {visibleCities.map((city) => (
            <g key={city.name}>
              <circle cx={city.x} cy={city.y} r="1.1" fill="#334155" stroke="#FFFFFF" strokeWidth="0.4" />
              <text
                x={city.x + 1.9}
                y={city.y + 0.8}
                fontSize="2.45"
                fill="#1E293B"
                fontFamily="DM Sans, sans-serif"
                fontWeight="700"
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth="0.7"
              >
                {city.name}
              </text>
            </g>
          ))}

          {!fleetMode ? (
            <>
              {/* Route base casing */}
              <path
                d={`M ${route.fromPoint.x} ${route.fromPoint.y} Q ${cx} ${cy} ${route.toPoint.x} ${route.toPoint.y}`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeDasharray="2.2 1.8"
                strokeLinecap="round"
              />
              {progress > 0 && (
                <path
                  d={`M ${route.fromPoint.x} ${route.fromPoint.y} Q ${cx} ${cy} ${route.toPoint.x} ${route.toPoint.y}`}
                  fill="none"
                  stroke="var(--tg-accent, #2563EB)"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(8, progress * 1.15)} 220`}
                />
              )}

              {/* Pickup pin */}
              <g transform={`translate(${route.fromPoint.x}, ${route.fromPoint.y})`} filter="url(#pinShadow)">
                <circle r="2.7" fill="#059669" stroke="#FFFFFF" strokeWidth="0.9" />
                <circle r="0.9" fill="#FFFFFF" />
              </g>
              {/* Drop pin */}
              <g transform={`translate(${route.toPoint.x}, ${route.toPoint.y})`} filter="url(#pinShadow)">
                <circle r="2.7" fill="#DC2626" stroke="#FFFFFF" strokeWidth="0.9" />
                <rect x="-0.85" y="-0.85" width="1.7" height="1.7" fill="#FFFFFF" />
              </g>

              {/* Moving cab marker */}
              {isLive && (
                <g transform={`translate(${vx}, ${vy})`} filter="url(#pinShadow)">
                  <circle r="5.2" fill="var(--tg-accent, #2563EB)" opacity="0.22">
                    <animate attributeName="r" values="3.5;6.5;3.5" dur="2.2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2.2s" repeatCount="indefinite" />
                  </circle>
                  <g transform={`rotate(${headingDeg})`}>
                    <rect x="-2.8" y="-1.6" width="5.6" height="3.2" rx="1" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.5" />
                    <rect x="-1" y="-1.1" width="2.2" height="2.2" rx="0.4" fill="#93C5FD" />
                  </g>
                </g>
              )}
            </>
          ) : (
            <>
              {/* Draw active route polylines first so markers sit above */}
              {fleetPositions.map(({vehicle, activeTrip, route: r, cpx, cpy}) => {
                if (!activeTrip || !r) return null;
                const isSelected = selectedEntry?.vehicle.id === vehicle.id;
                return (
                  <g key={`rt-${vehicle.id}`} opacity={isSelected ? 1 : 0.45}>
                    <path
                      d={`M ${r.fromPoint.x} ${r.fromPoint.y} Q ${cpx} ${cpy} ${r.toPoint.x} ${r.toPoint.y}`}
                      fill="none"
                      stroke={activeTrip.status === 'On Trip' ? '#059669' : '#2563EB'}
                      strokeWidth={isSelected ? '1.8' : '1.0'}
                      strokeDasharray={activeTrip.status === 'On Trip' ? 'none' : '1.8 1.5'}
                      strokeLinecap="round"
                    />
                    <circle cx={r.fromPoint.x} cy={r.fromPoint.y} r="1.4" fill="#059669" stroke="#FFFFFF" strokeWidth="0.4" />
                    <circle cx={r.toPoint.x} cy={r.toPoint.y} r="1.4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="0.4" />
                  </g>
                );
              })}

              {/* Vehicle markers */}
              {fleetPositions.map(({vehicle, activeTrip, px, py}) => {
                const isSelected = selectedEntry?.vehicle.id === vehicle.id;
                const color = statusDotColor(vehicle.status);
                const labelText =
                  vehicle.status === 'On Trip' && activeTrip
                    ? `${vehicle.id} · ${activeTrip.liveProgress}%`
                    : vehicle.id;
                const labelWidth = Math.max(12.5, labelText.length * 1.48);

                return (
                  <g
                    key={vehicle.id}
                    transform={`translate(${px}, ${py})`}
                    onClick={() => onSelectVehicle?.(vehicle.id)}
                    className="cursor-pointer"
                    filter="url(#pinShadow)"
                  >
                    {vehicle.status === 'On Trip' && (
                      <circle r="4.8" fill={color} opacity="0.22">
                        <animate attributeName="r" values="3.2;6.4;3.2" dur="2.2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    {isSelected && (
                      <circle r="4.6" fill="none" stroke="var(--tg-accent, #2563EB)" strokeWidth="0.8" />
                    )}
                    <circle r="3.1" fill={color} stroke="#FFFFFF" strokeWidth="0.85" />
                    {/* Crisp white mini cab silhouette */}
                    <rect x="-1.5" y="-0.8" width="3.0" height="1.6" rx="0.45" fill="#FFFFFF" />
                    {/* Tag above marker */}
                    <g transform="translate(0, -6.2)">
                      <rect
                        x={-labelWidth / 2}
                        y="-2.4"
                        width={labelWidth}
                        height="4.3"
                        rx="1.2"
                        fill={isSelected ? 'var(--tg-primary, #0F172A)' : '#1E293B'}
                      />
                      <text
                        x="0"
                        y="0.5"
                        textAnchor="middle"
                        fontSize="2.15"
                        fill="#FFFFFF"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {labelText}
                      </text>
                    </g>
                  </g>
                );
              })}
            </>
          )}
        </svg>

        {/* Top-left live status summary */}
        <div className="absolute top-3 left-3 flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-200/90 shadow-sm">
          <Navigation className={`w-3.5 h-3.5 ${isLive || fleetMode ? 'text-[#059669]' : 'text-[var(--tg-accent)]'}`} />
          <span className="text-[11px] font-semibold text-[#111B2B]">
            {fleetMode
              ? `Live Fleet · ${vehicles.filter((v) => v.status === 'On Trip').length} On Trip · ${vehicles.filter((v) => v.status === 'Available').length} Free`
              : isLive
                ? `Live Tracking · ${progress}% en route`
                : `${displayDistanceKm} km · Est. ${Math.floor(displayEtaMinutes / 60)}h ${displayEtaMinutes % 60}m`}
          </span>
        </div>

        {/* Top-right zoom & reset map controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-lg border border-slate-200/90 shadow-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom in"
            className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-[#334155] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom out"
            className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-[#334155] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset map view"
            className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-[#334155] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {!fleetMode && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 bg-white/95 backdrop-blur-sm px-3 py-2 rounded-lg border border-slate-200/90 shadow-sm text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span className="font-semibold text-[#111B2B] truncate">{fromName}</span>
              <span className="text-slate-400">→</span>
              <span className="font-semibold text-[#111B2B] truncate">{toName}</span>
            </div>
            <span className="font-mono text-[11px] font-bold text-[var(--tg-accent)] tabular-nums shrink-0">
              {displayDistanceKm} km
            </span>
          </div>
        )}
      </div>

      {/* Selected Vehicle Telemetry Bar in Fleet Mode */}
      {fleetMode && selectedEntry && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{backgroundColor: statusDotColor(selectedEntry.vehicle.status)}}
            >
              <Car className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#111B2B] truncate">
                {selectedEntry.vehicle.id} · {selectedEntry.vehicle.name}
                <span className="font-mono text-[11px] text-[#64748B] font-medium ml-2">
                  {selectedEntry.vehicle.registrationNumber}
                </span>
              </p>
              <p className="text-[11px] text-[#475569] truncate">
                {selectedEntry.activeTrip
                  ? `${selectedEntry.activeTrip.from} → ${selectedEntry.activeTrip.to} · ${selectedEntry.activeTrip.currentLocation}`
                  : selectedEntry.vehicle.lastLocationText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {selectedEntry.vehicle.ownershipType === 'Owner Attached' && (
              <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                Owner Attached
              </span>
            )}
            <span className="text-[11px] font-semibold text-[#111B2B]">
              {selectedEntry.vehicle.status}
              {selectedEntry.activeTrip?.status === 'On Trip' && (
                <span className="font-mono text-[#059669] ml-1 tabular-nums">
                  {selectedEntry.activeTrip.liveProgress}%
                </span>
              )}
            </span>
            {selectedEntry.driver && (
              <a
                href={`tel:${selectedEntry.driver.phone}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#111B2B] hover:border-slate-300"
              >
                <Phone className="w-3 h-3 text-[var(--tg-accent)]" />
                {selectedEntry.driver.name.split(' ')[0]}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
