import type {
  AppStatePayload,
  Booking,
  CustomerUser,
  Driver,
  Role,
  Vehicle,
} from '../types';
import {getLocalState, localApiRequest} from './mockBackend';
import fleetSuvImg from '../assets/images/fleet_suv_1796276072850.jpg';

export type OptimisticKind =
  | 'create-booking'
  | 'assign-driver'
  | 'driver-response'
  | 'verify-otp'
  | 'advance-progress'
  | 'complete-trip'
  | 'withdraw-wallet'
  | 'toggle-sharing'
  | 'update-customer'
  | 'update-driver'
  | 'register-vehicle'
  | 'register-driver'
  | 'register-customer'
  | 'update-settings'
  | 'notifications-read'
  | 'generic';

export interface OfflineQueueItem {
  id: string;
  createdAt: string;
  url: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  label: string;
  role: Role;
  optimisticKind: OptimisticKind;
  meta?: Record<string, unknown>;
}

export interface SyncStatusSnapshot {
  pendingCount: number;
  pendingItems: OfflineQueueItem[];
  isSyncing: boolean;
  lastSyncedAt: string | null;
  justSyncedCount: number;
  lastSyncNotice: string | null;
}

export interface SavedSessionData {
  role: Role;
  customerSession: CustomerUser | null;
  driverSession: Driver | null;
  adminLoggedIn: boolean;
}

const DB_NAME = 'travelsgo_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const STATE_KEY = 'cached_app_state';
const QUEUE_KEY = 'offline_sync_queue';

const LS_STATE_BACKUP = 'travelsgo_cached_state_v1';
const LS_QUEUE_BACKUP = 'travelsgo_sync_queue_v1';
const LS_SESSION_KEY = 'travelsgo_session_v1';
const LS_LAST_SYNCED_KEY = 'travelsgo_last_synced_v1';

type Listener = (snapshot: SyncStatusSnapshot) => void;

const listeners = new Set<Listener>();
let memoryQueue: OfflineQueueItem[] = [];
let memoryState: AppStatePayload | null = null;
let isSyncingFlag = false;
let justSyncedCount = 0;
let lastSyncNotice: string | null = null;
let justSyncedTimer: ReturnType<typeof setTimeout> | null = null;
let syncPromise: Promise<{
  syncedCount: number;
  remainingCount: number;
  latestState?: AppStatePayload;
}> | null = null;

function getLastSyncedAt(): string | null {
  try {
    return localStorage.getItem(LS_LAST_SYNCED_KEY);
  } catch {
    return null;
  }
}

function setLastSyncedAt(iso: string): void {
  try {
    localStorage.setItem(LS_LAST_SYNCED_KEY, iso);
  } catch {
    // Ignore quota errors
  }
}

export function saveSessionSnapshot(session: SavedSessionData): void {
  try {
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function loadSessionSnapshot(): SavedSessionData | null {
  try {
    const raw = localStorage.getItem(LS_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSessionData;
  } catch {
    return null;
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function getSyncSnapshot(): SyncStatusSnapshot {
  return {
    pendingCount: memoryQueue.length,
    pendingItems: [...memoryQueue],
    isSyncing: isSyncingFlag,
    lastSyncedAt: getLastSyncedAt(),
    justSyncedCount,
    lastSyncNotice,
  };
}

function notifyListeners(): void {
  const snap = getSyncSnapshot();
  for (const fn of listeners) {
    fn(snap);
  }
}

export function subscribeSyncStatus(fn: Listener): () => void {
  listeners.add(fn);
  fn(getSyncSnapshot());
  return () => {
    listeners.delete(fn);
  };
}

export async function loadOfflineQueue(): Promise<OfflineQueueItem[]> {
  const fromIdb = await idbGet<OfflineQueueItem[]>(QUEUE_KEY);
  if (Array.isArray(fromIdb)) {
    memoryQueue = fromIdb;
    notifyListeners();
    return fromIdb;
  }
  try {
    const raw = localStorage.getItem(LS_QUEUE_BACKUP);
    if (raw) {
      const parsed = JSON.parse(raw) as OfflineQueueItem[];
      if (Array.isArray(parsed)) {
        memoryQueue = parsed;
        notifyListeners();
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }
  memoryQueue = [];
  notifyListeners();
  return [];
}

async function persistQueue(queue: OfflineQueueItem[]): Promise<void> {
  memoryQueue = queue;
  await idbSet(QUEUE_KEY, queue);
  try {
    localStorage.setItem(LS_QUEUE_BACKUP, JSON.stringify(queue));
  } catch {
    // Ignore localStorage quota exceeded for large base64 uploads (IndexedDB holds it)
  }
  notifyListeners();
}

export async function loadBaseCachedState(): Promise<AppStatePayload | null> {
  if (memoryState) return memoryState;
  const fromIdb = await idbGet<AppStatePayload>(STATE_KEY);
  if (fromIdb) {
    memoryState = fromIdb;
    return fromIdb;
  }
  try {
    const raw = localStorage.getItem(LS_STATE_BACKUP);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStatePayload;
      memoryState = parsed;
      return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

export async function saveBaseCachedState(state: AppStatePayload): Promise<void> {
  memoryState = state;
  await idbSet(STATE_KEY, state);
  try {
    localStorage.setItem(LS_STATE_BACKUP, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export async function getEffectiveState(
  serverState?: AppStatePayload | null,
): Promise<AppStatePayload | null> {
  const queue =
    memoryQueue.length > 0 ? memoryQueue : await loadOfflineQueue();
  const base = serverState ?? getLocalState();
  await saveBaseCachedState(base);
  return queue.reduce((acc, item) => applyOptimisticMutation(acc, item), base);
}

function formatNowLabel(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function applyOptimisticMutation(
  prev: AppStatePayload,
  item: OfflineQueueItem,
): AppStatePayload {
  const state: AppStatePayload = {
    ...prev,
    customers: prev.customers.map((c) => ({...c})),
    vehicles: prev.vehicles.map((v) => ({...v})),
    drivers: prev.drivers.map((d) => ({...d})),
    bookings: prev.bookings.map((b) => ({...b})),
    walletTransactions: prev.walletTransactions.map((w) => ({...w})),
    notifications: prev.notifications.map((n) => ({...n})),
    rentalPackages: prev.rentalPackages ? prev.rentalPackages.map((p) => ({...p})) : [],
    coupons: prev.coupons ? prev.coupons.map((c) => ({...c})) : [],
    ownerVehicleRequests: prev.ownerVehicleRequests
      ? prev.ownerVehicleRequests.map((r) => ({...r}))
      : [],
    ownerPayouts: prev.ownerPayouts ? prev.ownerPayouts.map((p) => ({...p})) : [],
    sosAlerts: prev.sosAlerts ? prev.sosAlerts.map((s) => ({...s})) : [],
    settings: {...prev.settings},
  };
  const body = (item.body || {}) as Record<string, any>;
  const meta = (item.meta || {}) as Record<string, any>;

  switch (item.optimisticKind) {
    case 'create-booking': {
      const clientId = String(body.clientId || meta.clientId || `TG-OFF-${Date.now()}`);
      if (state.bookings.some((b) => b.id === clientId)) break;
      const veh = state.vehicles.find((v) => v.id === body.vehicleId);
      const distanceKm = Math.max(5, Number(body.distanceKm) || 50);
      const tripType = body.tripType === 'Two way' ? 'Two way' : 'One way';
      const billableKm = tripType === 'Two way' ? distanceKm * 2 : distanceKm;
      const allowance =
        tripType === 'Two way' ? state.settings.twoWayDriverAllowance || 350 : 0;
      const estimatedAmount = veh
        ? veh.baseFare + billableKm * veh.pricePerKm + allowance
        : Number(meta.estimatedAmount || 0);

      const optimisticBooking: Booking = {
        id: clientId,
        customerId: String(body.customerId || 'CUST-101'),
        customerName: String(body.customerName || 'Guest Customer'),
        customerPhone: String(body.customerPhone || ''),
        from: String(body.from || ''),
        to: String(body.to || ''),
        distanceKm,
        billableKm,
        date: String(body.date || ''),
        pickupTime: String(body.pickupTime || '09:00'),
        endPickupTime: String(body.endPickupTime || '18:00'),
        passengers: Math.max(1, Number(body.passengers) || 1),
        tripType,
        vehicleId: String(body.vehicleId || veh?.id || ''),
        vehicleName: veh?.name || String(meta.vehicleName || 'Selected Vehicle'),
        vehicleNumber: veh?.registrationNumber || String(meta.vehicleNumber || ''),
        ratePerKm: veh?.pricePerKm || Number(meta.ratePerKm || 16),
        estimatedAmount,
        specialPersons: Array.isArray(body.specialPersons) ? body.specialPersons : [],
        specialRequirements: String(body.specialRequirements || ''),
        status: 'Pending',
        driverId: null,
        driverName: 'Awaiting assignment',
        driverPhone: '',
        otp: '',
        driverAccepted: false,
        liveProgress: 0,
        currentLocation: 'Saved offline · Will sync to dispatch when online',
        familySharingEnabled:
          typeof body.familySharingEnabled === 'boolean' ? body.familySharingEnabled : true,
        salaryCredited: false,
        createdAt: item.createdAt,
        syncPending: true,
      };
      state.bookings.unshift(optimisticBooking);
      break;
    }

    case 'assign-driver': {
      const bookingId = String(meta.bookingId || '');
      const driverId = String(body.driverId || '');
      const booking = state.bookings.find((b) => b.id === bookingId);
      const driver = state.drivers.find((d) => d.id === driverId);
      if (booking && driver) {
        if (booking.driverId && booking.driverId !== driver.id) {
          const oldD = state.drivers.find((d) => d.id === booking.driverId);
          if (oldD && oldD.availability !== 'On Trip') oldD.availability = 'Free';
        }
        const waitMode =
          body.requireConfirmation !== undefined
            ? Boolean(body.requireConfirmation)
            : Boolean(state.settings.defaultRequireDriverAccept);
        booking.driverId = driver.id;
        booking.driverName = driver.name;
        booking.driverPhone = driver.phone;
        booking.driverPhotoUrl = driver.photoUrl;
        booking.otp = String(body.otp || booking.otp || '4821');
        booking.driverAccepted = !waitMode;
        booking.status = waitMode ? 'Waiting Driver' : 'Confirmed';
        booking.currentLocation = waitMode
          ? `Waiting ${driver.name} confirmation (Offline queued)`
          : `Assigned to ${driver.name} · Ready for pickup OTP`;
        booking.syncPending = true;
        driver.availability = 'Waiting';
        const veh = state.vehicles.find((v) => v.id === booking.vehicleId);
        if (veh && veh.status === 'Available') {
          veh.status = 'Assigned';
          veh.currentRoute = `${booking.from} → ${booking.to}`;
        }
      }
      break;
    }

    case 'driver-response': {
      const bookingId = String(meta.bookingId || '');
      const action = body.action;
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (booking) {
        const driver = state.drivers.find((d) => d.id === booking.driverId);
        if (action === 'confirm') {
          booking.status = 'Confirmed';
          booking.driverAccepted = true;
          booking.currentLocation = `Confirmed by ${booking.driverName} · Ready for OTP`;
          booking.syncPending = true;
        } else if (action === 'cancel') {
          if (driver) driver.availability = 'Free';
          const veh = state.vehicles.find((v) => v.id === booking.vehicleId);
          if (veh && veh.status === 'Assigned') veh.status = 'Available';
          booking.status = 'Pending';
          booking.driverId = null;
          booking.driverName = 'Awaiting reassignment';
          booking.driverPhone = '';
          booking.driverPhotoUrl = undefined;
          booking.driverAccepted = false;
          booking.otp = '';
          booking.reassignNote = String(body.reason || 'Returned offline for reassignment');
          booking.currentLocation = 'Returned to Super Admin queue (Pending sync)';
          booking.syncPending = true;
        }
      }
      break;
    }

    case 'verify-otp': {
      const bookingId = String(meta.bookingId || '');
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (booking) {
        booking.status = 'On Trip';
        booking.driverAccepted = true;
        booking.liveProgress = Math.max(12, booking.liveProgress);
        booking.currentLocation = `Departed ${booking.from} · Saved offline`;
        booking.syncPending = true;
        const driver = state.drivers.find((d) => d.id === booking.driverId);
        if (driver) driver.availability = 'On Trip';
        const veh = state.vehicles.find((v) => v.id === booking.vehicleId);
        if (veh) {
          veh.status = 'On Trip';
          veh.liveProgress = booking.liveProgress;
          veh.currentRoute = `${booking.from} → ${booking.to}`;
        }
      }
      break;
    }

    case 'advance-progress': {
      const bookingId = String(meta.bookingId || '');
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (booking) {
        const nextProgress = Math.min(98, (booking.liveProgress || 10) + 20);
        booking.liveProgress = nextProgress;
        booking.currentLocation = `En route ${booking.from} → ${booking.to} · ${nextProgress}%`;
        booking.syncPending = true;
      }
      break;
    }

    case 'complete-trip': {
      const bookingId = String(meta.bookingId || '');
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (booking) {
        booking.status = 'Completed';
        booking.liveProgress = 100;
        booking.currentLocation = `Completed at ${booking.to} (Pending sync)`;
        booking.syncPending = true;
        const veh = state.vehicles.find((v) => v.id === booking.vehicleId);
        if (veh) {
          veh.status = 'Available';
          veh.liveProgress = 0;
          veh.currentRoute = `Idle at ${booking.to}`;
        }
        const driver = state.drivers.find((d) => d.id === booking.driverId);
        if (driver) {
          const hasMore = state.bookings.some(
            (b) => b.driverId === driver.id && b.id !== booking.id && b.status === 'Waiting Driver',
          );
          driver.availability = hasMore ? 'Waiting' : 'Free';
          if (!booking.salaryCredited) {
            const pay = driver.perTripSalary;
            const bonus = driver.completionBonus;
            driver.walletBalance += pay + bonus;
            driver.totalEarned += pay + bonus;
            driver.tripsCompleted += 1;
            driver.totalDistanceKm += booking.billableKm;
            booking.salaryCredited = true;
            state.walletTransactions.unshift(
              {
                id: `WTX-OFF-SAL-${booking.id}`,
                driverId: driver.id,
                bookingId: booking.id,
                type: 'Trip Salary',
                amount: pay,
                description: `Trip pay (offline) · ${booking.from} → ${booking.to}`,
                timestamp: formatNowLabel(),
                syncPending: true,
              },
              {
                id: `WTX-OFF-BON-${booking.id}`,
                driverId: driver.id,
                bookingId: booking.id,
                type: 'Completion Bonus',
                amount: bonus,
                description: `Completion bonus (offline) · ${booking.id}`,
                timestamp: formatNowLabel(),
                syncPending: true,
              },
            );
          }
        }
      }
      break;
    }

    case 'withdraw-wallet': {
      const driverId = String(meta.driverId || '');
      const amount = Number(body.amount || 0);
      const driver = state.drivers.find((d) => d.id === driverId);
      if (driver && amount > 0 && amount <= driver.walletBalance) {
        driver.walletBalance -= amount;
        driver.totalWithdrawn += amount;
        driver.syncPending = true;
        state.walletTransactions.unshift({
          id: `WTX-OFF-${item.id}`,
          driverId: driver.id,
          type: 'Withdrawal',
          amount: -amount,
          description: `Withdrawal queued offline (${driver.bankName})`,
          timestamp: formatNowLabel(),
          syncPending: true,
        });
      }
      break;
    }

    case 'toggle-sharing': {
      const bookingId = String(meta.bookingId || '');
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (booking) {
        booking.familySharingEnabled = Boolean(body.enabled);
        booking.syncPending = true;
      }
      break;
    }

    case 'update-customer': {
      const customerId = String(meta.customerId || '');
      const cust = state.customers.find((c) => c.id === customerId);
      if (cust) {
        if (body.name) cust.name = String(body.name);
        if (body.phone) cust.phone = String(body.phone);
        if (body.email) cust.email = String(body.email);
        if (body.defaultPickup !== undefined) cust.defaultPickup = String(body.defaultPickup);
        if (body.emergencyContactName !== undefined)
          cust.emergencyContactName = String(body.emergencyContactName);
        if (body.emergencyContactPhone !== undefined)
          cust.emergencyContactPhone = String(body.emergencyContactPhone);
        if (typeof body.autoShareLocation === 'boolean')
          cust.autoShareLocation = body.autoShareLocation;
      }
      break;
    }

    case 'update-driver': {
      const driverId = String(meta.driverId || '');
      const driver = state.drivers.find((d) => d.id === driverId);
      if (driver) {
        if (body.availability) driver.availability = body.availability;
        if (body.phone) driver.phone = String(body.phone);
        if (body.bankName) driver.bankName = String(body.bankName);
        if (body.bankAccountNumber) driver.bankAccountNumber = String(body.bankAccountNumber);
        if (body.bankIfsc) driver.bankIfsc = String(body.bankIfsc);
        driver.syncPending = true;
      }
      break;
    }

    case 'register-vehicle': {
      const vid = String(body.id || meta.clientVehicleId || `TG-V0${state.vehicles.length + 1}`);
      if (state.vehicles.some((v) => v.id === vid)) break;
      const newVehicle: Vehicle = {
        id: vid,
        registrationNumber: String(body.registrationNumber || '').toUpperCase(),
        name: String(body.name || 'New Vehicle'),
        type: body.type || 'SUV / MUV',
        year: Number(body.year) || 2025,
        seats: Math.max(2, Number(body.seats) || 4),
        pricePerKm: Math.max(8, Number(body.pricePerKm) || 15),
        baseFare: Math.max(100, Number(body.baseFare) || 400),
        fuelType: body.fuelType || 'Diesel',
        ac: true,
        luggageCapacity: String(body.luggageCapacity || '4 bags'),
        features: ['AC', 'GPS Tracking', 'First-Aid Kit'],
        description: String(body.description || 'Registered offline · Pending sync'),
        imageUrl: String(body.imageUrl || fleetSuvImg),
        status: 'Available',
        currentRoute: 'Saved offline · Pending sync',
        lastLocationText: 'Central Depot',
        liveProgress: 0,
        syncPending: true,
      };
      state.vehicles.push(newVehicle);
      break;
    }

    case 'register-driver': {
      const did = String(body.id || meta.clientDriverId || `DRV-${101 + state.drivers.length}`);
      if (state.drivers.some((d) => d.id === did)) break;
      const newDriver: Driver = {
        id: did,
        name: String(body.name || ''),
        phone: String(body.phone || ''),
        username: String(body.username || '').toLowerCase(),
        photoUrl: typeof body.photoUrl === 'string' ? body.photoUrl : undefined,
        licenseNumber: String(body.licenseNumber || '').toUpperCase(),
        aadhaarNumber: String(body.aadhaarNumber || ''),
        panNumber: body.panNumber ? String(body.panNumber).toUpperCase() : undefined,
        bankAccountNumber: String(body.bankAccountNumber || ''),
        bankIfsc: String(body.bankIfsc || 'SBIN0001001').toUpperCase(),
        bankName: String(body.bankName || 'Primary Bank'),
        assignedVehicleId: String(body.assignedVehicleId || state.vehicles[0]?.id || 'TG-V01'),
        perTripSalary: Number(body.perTripSalary || 800),
        completionBonus: Number(body.completionBonus || 250),
        availability: 'Free',
        walletBalance: 0,
        totalEarned: 0,
        totalWithdrawn: 0,
        tripsCompleted: 0,
        totalDistanceKm: 0,
        joinedDate: formatNowLabel().split(',')[0],
        syncPending: true,
      };
      state.drivers.push(newDriver);
      break;
    }

    case 'register-customer': {
      const cid = String(body.id || meta.clientCustomerId || `CUST-${101 + state.customers.length}`);
      if (state.customers.some((c) => c.id === cid)) break;
      const cleanPhone = String(body.phone || '').replace(/\s+/g, '');
      const newCustomer: CustomerUser = {
        id: cid,
        name: String(body.name || ''),
        phone: String(body.phone || ''),
        email: String(body.email || `${cleanPhone || Date.now()}@travelsgo.customer`),
        defaultPickup: String(body.defaultPickup || 'Sivakasi'),
        emergencyContactName: body.emergencyContactName ? String(body.emergencyContactName) : undefined,
        emergencyContactPhone: body.emergencyContactPhone ? String(body.emergencyContactPhone) : undefined,
        autoShareLocation:
          typeof body.autoShareLocation === 'boolean' ? body.autoShareLocation : true,
        createdAt: item.createdAt,
        syncPending: true,
      };
      state.customers.unshift(newCustomer);
      break;
    }

    case 'update-settings': {
      state.settings = {
        ...state.settings,
        companyName: body.companyName ? String(body.companyName) : state.settings.companyName,
        supportPhone: body.supportPhone ? String(body.supportPhone) : state.settings.supportPhone,
        supportEmail: body.supportEmail ? String(body.supportEmail) : state.settings.supportEmail,
        supportWebsite:
          body.supportWebsite !== undefined
            ? String(body.supportWebsite)
            : state.settings.supportWebsite,
        twoWayDriverAllowance:
          body.twoWayDriverAllowance != null
            ? Number(body.twoWayDriverAllowance)
            : state.settings.twoWayDriverAllowance,
        defaultRequireDriverAccept:
          typeof body.defaultRequireDriverAccept === 'boolean'
            ? body.defaultRequireDriverAccept
            : state.settings.defaultRequireDriverAccept,
        liveSimulationEnabled:
          typeof body.liveSimulationEnabled === 'boolean'
            ? body.liveSimulationEnabled
            : state.settings.liveSimulationEnabled,
        themeId: body.themeId ? String(body.themeId) : state.settings.themeId,
        customAccentColor: body.customAccentColor
          ? String(body.customAccentColor)
          : state.settings.customAccentColor,
      };
      break;
    }

    case 'notifications-read': {
      const targetRole = body.role;
      state.notifications = state.notifications.map((n) =>
        !targetRole || n.role === targetRole ? {...n, read: true} : n,
      );
      break;
    }
  }

  return state;
}



export async function syncPendingQueue(): Promise<{
  syncedCount: number;
  remainingCount: number;
  latestState?: AppStatePayload;
}> {
  if (syncPromise) return syncPromise;
  syncPromise = (async () => {
    const queue = await loadOfflineQueue();
    if (queue.length === 0) {
      return {syncedCount: 0, remainingCount: 0, latestState: getLocalState()};
    }
    let syncedCount = 0;
    let latestState: AppStatePayload = getLocalState();
    for (const item of queue) {
      const res = localApiRequest(item.url, item.method, item.body);
      if (res.data?.state) latestState = res.data.state as AppStatePayload;
      syncedCount += 1;
    }
    await persistQueue([]);
    await saveBaseCachedState(latestState);
    setLastSyncedAt(new Date().toISOString());
    notifyListeners();
    syncPromise = null;
    return {syncedCount, remainingCount: 0, latestState};
  })();
  return syncPromise;
}

export interface MutationParams {
  url: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  label: string;
  role: Role;
  optimisticKind?: OptimisticKind;
  meta?: Record<string, unknown>;
  offlineValidator?: (state: AppStatePayload) => string | null;
}

export interface MutationResult {
  ok: boolean;
  offlineQueued: boolean;
  data?: any;
  error?: string;
}

export async function runOrQueueMutation(
  params: MutationParams,
): Promise<MutationResult> {
  const res = localApiRequest(params.url, params.method, params.body);
  if (!res.ok) {
    return {
      ok: false,
      offlineQueued: false,
      error: res.error || 'Request failed',
      data: res.data,
    };
  }
  if (res.data?.state) {
    await saveBaseCachedState(res.data.state as AppStatePayload);
    setLastSyncedAt(new Date().toISOString());
    notifyListeners();
  }
  return {ok: true, offlineQueued: false, data: res.data};
}

export function startAutoSyncMonitor(
  onSyncedState: (state?: AppStatePayload) => void,
): () => void {
  const triggerSync = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const queue = await loadOfflineQueue();
    if (queue.length === 0) return;
    const result = await syncPendingQueue();
    if (result.syncedCount > 0) {
      onSyncedState(result.latestState);
    }
  };

  const handleOnline = () => {
    void triggerSync();
  };

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void triggerSync();
    }
  };

  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibility);

  // Periodic background retry when offline mutations are queued (handles flaky mobile connections)
  const interval = setInterval(() => {
    if (memoryQueue.length > 0 && (typeof navigator === 'undefined' || navigator.onLine)) {
      void triggerSync();
    }
  }, 4000);

  // Initial check on mount
  void loadOfflineQueue().then(() => triggerSync());

  return () => {
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibility);
    clearInterval(interval);
  };
}
