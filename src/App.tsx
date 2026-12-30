import React, {useCallback, useEffect, useState} from 'react';
import {
  Car,
  User,
  ShieldCheck,
  Bell,
  RotateCcw,
  Palette,
} from 'lucide-react';
import type {
  AppStatePayload,
  CustomerUser,
  Driver,
  Role,
} from './types';
import {AuthGate} from './components/AuthGate';
import {CustomerPortal} from './components/CustomerPortal';
import {DriverPortal} from './components/DriverPortal';
import {AdminPortal} from './components/AdminPortal';
import {SharedTrackView} from './components/SharedTrackView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {OfflineIndicator} from './components/OfflineIndicator';
import {
  getEffectiveState,
  loadSessionSnapshot,
  runOrQueueMutation,
  saveSessionSnapshot,
  startAutoSyncMonitor,
} from './utils/offlineSync';
import {
  applyThemeToDocument,
  loadSavedThemeConfig,
  saveThemeConfig,
  type ActiveThemeConfig,
} from './utils/theme';
import {ThemePicker} from './components/ThemePicker';

export default function App() {
  const savedSession = loadSessionSnapshot();
  const [role, setRole] = useState<Role>(savedSession?.role || 'Customer');
  const [theme, setTheme] = useState<ActiveThemeConfig>(() => {
    const initial = loadSavedThemeConfig() || {
      themeId: 'cobalt',
      customAccentColor: '#356AE6',
    };
    applyThemeToDocument(initial);
    return initial;
  });
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [customerSession, setCustomerSession] = useState<CustomerUser | null>(
    savedSession?.customerSession ?? null,
  );
  const [driverSession, setDriverSession] = useState<Driver | null>(
    savedSession?.driverSession ?? null,
  );
  const [adminLoggedIn, setAdminLoggedIn] = useState<boolean>(
    savedSession?.adminLoggedIn ?? false,
  );

  const handleThemeChange = useCallback((next: ActiveThemeConfig) => {
    setTheme(next);
    saveThemeConfig(next);
    void runOrQueueMutation({
      url: '/api/settings',
      method: 'PATCH',
      body: {themeId: next.themeId, customAccentColor: next.customAccentColor},
      label: 'Update app theme color',
      role: 'Admin',
      optimisticKind: 'update-settings',
    });
  }, []);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showThemePopover, setShowThemePopover] = useState(false);
  const [shareTrackId, setShareTrackId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('track');
  });

  const applyStateToView = useCallback((effective: AppStatePayload | null) => {
    if (!effective) return;
    setState(effective);
    if (!loadSavedThemeConfig() && effective.settings?.themeId) {
      const serverTheme: ActiveThemeConfig = {
        themeId: effective.settings.themeId,
        customAccentColor: effective.settings.customAccentColor || '#356AE6',
      };
      setTheme(serverTheme);
      applyThemeToDocument(serverTheme);
    }
    setCustomerSession((prev) =>
      prev ? effective.customers.find((c) => c.id === prev.id) || prev : null,
    );
    setDriverSession((prev) =>
      prev ? effective.drivers.find((d) => d.id === prev.id) || prev : null,
    );
  }, []);

  const fetchState = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = await getEffectiveState();
        applyStateToView(cached);
        return;
      }
      const res = await fetch('/api/state');
      if (!res.ok) {
        const cached = await getEffectiveState();
        applyStateToView(cached);
        return;
      }
      const data = (await res.json()) as AppStatePayload;
      const effective = await getEffectiveState(data);
      applyStateToView(effective);
    } catch {
      const cached = await getEffectiveState();
      applyStateToView(cached);
    } finally {
      setLoading(false);
    }
  }, [applyStateToView]);

  useEffect(() => {
    saveSessionSnapshot({
      role,
      customerSession,
      driverSession,
      adminLoggedIn,
    });
  }, [role, customerSession, driverSession, adminLoggedIn]);

  useEffect(() => {
    let active = true;
    // Render cached offline state immediately while fetching latest from server
    void getEffectiveState().then((cached) => {
      if (active && cached) {
        applyStateToView(cached);
        setLoading(false);
      }
    });
    void fetchState();
    const timer = setInterval(fetchState, 4000);
    const stopAutoSync = startAutoSyncMonitor((syncedState) => {
      if (!active) return;
      if (syncedState) {
        void getEffectiveState(syncedState).then(applyStateToView);
      } else {
        void fetchState();
      }
    });
    return () => {
      active = false;
      clearInterval(timer);
      stopAutoSync();
    };
  }, [fetchState, applyStateToView]);

  const handleAuthenticated = (authRole: Role, user: any) => {
    if (authRole === 'Customer') setCustomerSession(user);
    if (authRole === 'Driver') setDriverSession(user);
    if (authRole === 'Admin') setAdminLoggedIn(true);
    fetchState();
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/demo/reset', {method: 'POST'});
    if (res.ok) {
      const data = await res.json();
      setState(data.state);
      setCustomerSession(null);
      setDriverSession(null);
      setAdminLoggedIn(false);
    }
  };

  const openSharePreview = (bookingId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('track', bookingId);
    window.history.pushState({}, '', url.toString());
    setShareTrackId(bookingId);
  };

  const exitShareView = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('track');
    window.history.pushState({}, '', url.toString());
    setShareTrackId(null);
  };

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[var(--tg-surface)] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--tg-primary)] text-white flex items-center justify-center mx-auto shadow-md">
            <Car className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[#475569]">Preparing workspace...</p>
        </div>
      </div>
    );
  }

  if (shareTrackId) {
    const targetBooking = state.bookings.find((b) => b.id === shareTrackId);
    return (
      <SharedTrackView
        booking={targetBooking}
        trackId={shareTrackId}
        onExitShareView={exitShareView}
      />
    );
  }

  const roleNotifications = state.notifications.filter((n) => n.role === role);
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const markNotificationsRead = async () => {
    setShowNotifications((prev) => !prev);
    if (unreadCount > 0) {
      await runOrQueueMutation({
        url: '/api/notifications/read',
        method: 'POST',
        body: {role},
        label: `Mark ${role} alerts read`,
        role,
        optimisticKind: 'notifications-read',
      });
      await fetchState();
    }
  };

  const isRoleAuthenticated =
    (role === 'Customer' && customerSession !== null) ||
    (role === 'Driver' && driverSession !== null) ||
    (role === 'Admin' && adminLoggedIn);

  const brandName = state.settings?.companyName || 'TravelsGo';

  return (
    <div className="min-h-screen text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setRole('Customer');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-[var(--tg-primary)] text-white flex items-center justify-center shadow-xs group-hover:bg-[var(--tg-accent)] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 17H3a1 1 0 0 1-1-1v-4l2.5-5.5A2 2 0 0 1 6.3 5h11.4a2 2 0 0 1 1.8 1.5L22 12v4a1 1 0 0 1-1 1h-2" />
                <circle cx="7.5" cy="17" r="2.2" />
                <circle cx="16.5" cy="17" r="2.2" />
                <path d="M9.7 17h4.6" />
              </svg>
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[var(--tg-primary)]">
              {brandName === 'TravelsGo' ? (
                <>
                  Travels<span className="text-[var(--tg-accent)]">Go</span>
                </>
              ) : (
                brandName
              )}
            </span>
          </a>

          <nav className="flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl">
            {(
              [
                {id: 'Customer', label: 'Customer', icon: User},
                {id: 'Driver', label: 'Driver App', icon: Car},
                {id: 'Admin', label: 'Super App', icon: ShieldCheck},
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`px-3 sm:px-4 h-8 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[var(--tg-primary)] shadow-[0_1px_3px_rgba(15,23,42,0.1)]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[var(--tg-accent)]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0 relative">
            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => {
                setShowThemePopover((prev) => !prev);
                setShowNotifications(false);
              }}
              title="Change app theme color"
              className="h-9 px-2.5 sm:px-3 rounded-lg hover:bg-slate-100 text-xs font-semibold text-[#334155] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                style={{backgroundColor: 'var(--tg-accent)'}}
              />
              <span className="hidden sm:inline">Theme</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowThemePopover(false);
                void markNotificationsRead();
              }}
              title="Notifications"
              className="h-9 px-2.5 sm:px-3 rounded-lg hover:bg-slate-100 text-xs font-semibold text-[#334155] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-4 h-4 text-[#475569]" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="font-mono text-[11px] font-bold text-[var(--tg-accent)] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset demo data"
              aria-label="Reset demo data"
              className="h-9 w-9 rounded-lg hover:bg-slate-100 text-[#64748B] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {showThemePopover && (
              <div className="absolute right-0 top-12 w-76 bg-white border border-slate-200/90 rounded-2xl shadow-[0_18px_48px_-14px_rgba(15,23,42,0.2)] p-4 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5 text-[var(--tg-accent)]" />
                    <span className="text-xs font-bold text-[#0F172A]">Theme Colors</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowThemePopover(false)}
                    className="text-[11px] font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                  >
                    Done
                  </button>
                </div>
                <ThemePicker theme={theme} onChange={handleThemeChange} compact />
              </div>
            )}

            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200/90 rounded-2xl shadow-[0_18px_48px_-14px_rgba(15,23,42,0.2)] p-4 z-50 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-bold text-[#0F172A]">
                    {role} Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-[11px] font-semibold text-[var(--tg-accent)] hover:underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {roleNotifications.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-3 text-center">You&apos;re all caught up.</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {roleNotifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="text-xs py-2.5 first:pt-0 last:pb-0">
                        <p className="font-semibold text-[#0F172A]">{n.title}</p>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {!isRoleAuthenticated ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-center">
          <div className="space-y-6">
            <div className="space-y-3.5">
              <p className="text-xs font-semibold text-[var(--tg-accent)]">
                {brandName} · Mobility &amp; Fleet Operations Platform
              </p>
              <h1 className="font-display text-3xl sm:text-[2.65rem] font-extrabold text-[var(--tg-primary)] tracking-tight text-balance leading-[1.1]">
                {role === 'Customer'
                  ? 'Book verified rides with instant distance and upfront fares.'
                  : role === 'Driver'
                    ? 'Accept trips, verify pickup OTPs, and withdraw earnings anytime.'
                    : 'Manage fleet vehicles, owner rentals, drivers, and live dispatch.'}
              </h1>
              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed max-w-xl">
                {role === 'Customer'
                  ? 'City rides, hourly rental packages, outstation round trips, airport transfers, SOS safety alerts, and owner vehicle leasing — all from web or mobile.'
                  : role === 'Driver'
                    ? 'Go online in one tap, call passengers directly, verify OTP before starting, and track daily earnings with instant bank withdrawals.'
                    : 'Track live South India highway operations, approve owner vehicle requests, schedule inspections, manage coupons, and settle payouts.'}
              </p>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.22)] aspect-[16/8.2] bg-[var(--tg-primary)]">
              <img
                src="/src/assets/images/hero_travel_suv_1796276072648.jpg"
                alt={`${brandName} touring SUV fleet on highway`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.22) 55%, transparent 100%)',
                }}
              />
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 grid grid-cols-3 gap-4 text-white">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums leading-none">
                    {state.vehicles.length}
                  </p>
                  <p className="text-[11px] text-slate-200 mt-1">Fleet Vehicles</p>
                </div>
                <div className="border-l border-white/20 pl-4">
                  <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums leading-none">
                    {state.drivers.length}
                  </p>
                  <p className="text-[11px] text-slate-200 mt-1">Verified Drivers</p>
                </div>
                <div className="border-l border-white/20 pl-4">
                  <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums leading-none">
                    {state.bookings.length}
                  </p>
                  <p className="text-[11px] text-slate-200 mt-1">Active Trips</p>
                </div>
              </div>
            </div>
          </div>

          <AuthGate
            role={role}
            drivers={state.drivers}
            customers={state.customers}
            onAuthenticated={handleAuthenticated}
          />
        </main>
      ) : role === 'Customer' && customerSession ? (
        <CustomerPortal
          customer={customerSession}
          vehicles={state.vehicles}
          bookings={state.bookings}
          notifications={state.notifications}
          rentalPackages={state.rentalPackages || []}
          coupons={state.coupons || []}
          ownerRequests={state.ownerVehicleRequests || []}
          ownerPayouts={state.ownerPayouts || []}
          settings={state.settings}
          theme={theme}
          onThemeChange={handleThemeChange}
          onRefresh={fetchState}
          onOpenSharePreview={openSharePreview}
          onSignOut={() => setCustomerSession(null)}
        />
      ) : role === 'Driver' && driverSession ? (
        <DriverPortal
          driver={driverSession}
          vehicles={state.vehicles}
          bookings={state.bookings}
          transactions={state.walletTransactions}
          theme={theme}
          onThemeChange={handleThemeChange}
          onRefresh={fetchState}
          onSignOut={() => setDriverSession(null)}
        />
      ) : (
        <AdminPortal
          customers={state.customers}
          vehicles={state.vehicles}
          drivers={state.drivers}
          bookings={state.bookings}
          rentalPackages={state.rentalPackages || []}
          coupons={state.coupons || []}
          ownerRequests={state.ownerVehicleRequests || []}
          ownerPayouts={state.ownerPayouts || []}
          sosAlerts={state.sosAlerts || []}
          notifications={state.notifications}
          settings={state.settings}
          theme={theme}
          onThemeChange={handleThemeChange}
          onRefresh={fetchState}
          onResetDemo={handleResetDemo}
          onSignOut={() => setAdminLoggedIn(false)}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}
