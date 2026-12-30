import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'travelsgo.json');

interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  photoUrl?: string;
  defaultPickup?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  autoShareLocation?: boolean;
  createdAt: string;
}

interface VehicleRecord {
  id: string;
  registrationNumber: string;
  name: string;
  type: 'Sedan' | 'SUV / MUV' | 'Traveller Van' | 'Executive Van';
  year: number;
  seats: number;
  pricePerKm: number;
  baseFare: number;
  fuelType: 'Diesel' | 'Petrol' | 'CNG' | 'EV';
  ac: boolean;
  luggageCapacity: string;
  features: string[];
  description: string;
  imageUrl: string;
  status: 'Available' | 'Assigned' | 'On Trip' | 'Maintenance';
  currentRoute: string;
  lastLocationText: string;
  liveProgress: number;
  ownershipType?: 'Company' | 'Owner Attached';
  ownerName?: string;
  ownerPhone?: string;
  monthlyRent?: number;
  rentalRequestId?: string;
}

interface DriverRecord {
  id: string;
  name: string;
  phone: string;
  username: string;
  password: string;
  photoUrl?: string;
  licenseNumber: string;
  aadhaarNumber: string;
  panNumber?: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  assignedVehicleId: string;
  perTripSalary: number;
  completionBonus: number;
  availability: 'Free' | 'Waiting' | 'On Trip' | 'Offline';
  walletBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  tripsCompleted: number;
  totalDistanceKm: number;
  ratingAvg?: number;
  ratingCount?: number;
  joinedDate: string;
}

interface RentalPackageRecord {
  id: string;
  label: string;
  hours: number;
  kmLimit: number;
  basePriceSedan: number;
  basePriceSuv: number;
  basePriceVan: number;
  extraKmCharge: number;
  extraHourCharge: number;
  active: boolean;
}

interface CouponOfferRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'Flat' | 'Percent';
  discountValue: number;
  minFare: number;
  maxDiscount: number;
  active: boolean;
  usageCount: number;
}

interface OwnerVehicleRequestRecord {
  id: string;
  customerId: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  vehicleName: string;
  registrationNumber: string;
  vehicleType: VehicleRecord['type'];
  year: number;
  seats: number;
  fuelType: VehicleRecord['fuelType'];
  photoUrl: string;
  city: string;
  expectedMonthlyRent: number;
  agreedMonthlyRent?: number;
  queryMessage: string;
  documents: {
    rcBook: boolean;
    insurance: boolean;
    permit: boolean;
    fitnessCert: boolean;
    puc: boolean;
  };
  documentsVerified?: boolean;
  conditionNotes?: string;
  status:
    | 'Pending Review'
    | 'Bring to Office'
    | 'Inspector Coming'
    | 'Accepted'
    | 'Rejected';
  adminMessage?: string;
  inspectionDate?: string;
  inspectorName?: string;
  inspectorPhone?: string;
  officeAddress?: string;
  attachedVehicleId?: string;
  totalPaidToOwner: number;
  acceptedAt?: string;
  createdAt: string;
}

interface OwnerPayoutRecord {
  id: string;
  requestId: string;
  vehicleId?: string;
  ownerName: string;
  monthLabel: string;
  amount: number;
  paymentMode: 'Bank Transfer' | 'UPI' | 'Cash';
  reference: string;
  note?: string;
  paidAt: string;
}

interface SosAlertRecord {
  id: string;
  bookingId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  location: string;
  message: string;
  status: 'Active' | 'Resolved';
  createdAt: string;
  resolvedAt?: string;
}

interface BookingRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  bookingCategory?: 'City Ride' | 'Rental Package' | 'Outstation' | 'Airport';
  airportDirection?: 'Pickup' | 'Drop';
  rentalPackageId?: string;
  rentalPackageLabel?: string;
  extraKmCharge?: number;
  extraHourCharge?: number;
  isAdvanceBooking?: boolean;
  from: string;
  to: string;
  distanceKm: number;
  billableKm: number;
  date: string;
  pickupTime: string;
  endPickupTime: string;
  passengers: number;
  tripType: 'One way' | 'Two way';
  vehicleId: string;
  vehicleName: string;
  vehicleNumber: string;
  ratePerKm: number;
  subtotalAmount?: number;
  couponCode?: string;
  discountAmount?: number;
  commissionAmount?: number;
  estimatedAmount: number;
  paymentMethod?: 'Cash' | 'Online';
  paymentStatus?: 'Pending' | 'Paid';
  paymentRef?: string;
  specialPersons: string[];
  specialRequirements: string;
  status: 'Pending' | 'Waiting Driver' | 'Confirmed' | 'On Trip' | 'Completed' | 'Cancelled';
  driverId: string | null;
  driverName: string;
  driverPhone: string;
  driverPhotoUrl?: string;
  otp: string;
  driverAccepted: boolean;
  reassignNote?: string;
  cancelReason?: string;
  cancelledBy?: 'Customer' | 'Driver' | 'Admin';
  cancelledAt?: string;
  rating?: number;
  reviewComment?: string;
  ratedAt?: string;
  liveProgress: number;
  currentLocation: string;
  familySharingEnabled: boolean;
  salaryCredited: boolean;
  createdAt: string;
}

interface WalletTxRecord {
  id: string;
  driverId: string;
  bookingId?: string;
  type: 'Trip Salary' | 'Completion Bonus' | 'Withdrawal';
  amount: number;
  description: string;
  bankRef?: string;
  timestamp: string;
}

interface NotificationRecord {
  id: string;
  role: 'Customer' | 'Driver' | 'Admin';
  targetId?: string;
  title: string;
  message: string;
  bookingId?: string;
  read: boolean;
  createdAt: string;
}

interface CompanySettingsRecord {
  companyName: string;
  supportPhone: string;
  supportEmail: string;
  supportWebsite?: string;
  officeAddress?: string;
  twoWayDriverAllowance: number;
  defaultExtraKmCharge?: number;
  defaultExtraHourCharge?: number;
  platformCommissionPercent?: number;
  defaultRequireDriverAccept: boolean;
  liveSimulationEnabled: boolean;
  currencySymbol: string;
  adminPassword: string;
  themeId?: string;
  customAccentColor?: string;
}

interface DatabaseSchema {
  customers: CustomerRecord[];
  vehicles: VehicleRecord[];
  drivers: DriverRecord[];
  bookings: BookingRecord[];
  walletTransactions: WalletTxRecord[];
  notifications: NotificationRecord[];
  rentalPackages?: RentalPackageRecord[];
  coupons?: CouponOfferRecord[];
  ownerVehicleRequests?: OwnerVehicleRequestRecord[];
  ownerPayouts?: OwnerPayoutRecord[];
  sosAlerts?: SosAlertRecord[];
  settings: CompanySettingsRecord;
}

const DEFAULT_SETTINGS: CompanySettingsRecord = {
  companyName: 'FFIT CAB',
  supportPhone: '+91 95005 53499',
  supportEmail: 'futurefusioninfotech@gmail.com',
  supportWebsite: 'https://futurefusioninfotech.com/',
  officeAddress: 'No. 42, Bye-Pass Main Road, Sivakasi – 626123',
  twoWayDriverAllowance: 350,
  defaultExtraKmCharge: 14,
  defaultExtraHourCharge: 220,
  platformCommissionPercent: 12,
  defaultRequireDriverAccept: false,
  liveSimulationEnabled: true,
  currencySymbol: '₹',
  adminPassword: 'admin123',
  themeId: 'cobalt',
  customAccentColor: '#356AE6',
};

const DEFAULT_RENTAL_PACKAGES: RentalPackageRecord[] = [
  {
    id: 'PKG-2H',
    label: '2 Hours – 20 KM',
    hours: 2,
    kmLimit: 20,
    basePriceSedan: 650,
    basePriceSuv: 950,
    basePriceVan: 1450,
    extraKmCharge: 14,
    extraHourCharge: 200,
    active: true,
  },
  {
    id: 'PKG-4H',
    label: '4 Hours – 40 KM',
    hours: 4,
    kmLimit: 40,
    basePriceSedan: 1150,
    basePriceSuv: 1650,
    basePriceVan: 2450,
    extraKmCharge: 14,
    extraHourCharge: 220,
    active: true,
  },
  {
    id: 'PKG-8H',
    label: '8 Hours – 80 KM',
    hours: 8,
    kmLimit: 80,
    basePriceSedan: 2100,
    basePriceSuv: 2950,
    basePriceVan: 4400,
    extraKmCharge: 15,
    extraHourCharge: 250,
    active: true,
  },
];

const DEFAULT_COUPONS: CouponOfferRecord[] = [
  {
    id: 'CPN-1',
    code: 'WELCOME150',
    title: 'First Ride Discount',
    description: 'Flat ₹150 off on rides above ₹900',
    discountType: 'Flat',
    discountValue: 150,
    minFare: 900,
    maxDiscount: 150,
    active: true,
    usageCount: 14,
  },
  {
    id: 'CPN-2',
    code: 'AIRPORT10',
    title: 'Airport Transfer Saver',
    description: '10% off up to ₹300 on airport pickups & drops',
    discountType: 'Percent',
    discountValue: 10,
    minFare: 600,
    maxDiscount: 300,
    active: true,
    usageCount: 9,
  },
  {
    id: 'CPN-3',
    code: 'OUTSTATION250',
    title: 'Weekend Outstation Offer',
    description: 'Flat ₹250 off on bookings above ₹2,000',
    discountType: 'Flat',
    discountValue: 250,
    minFare: 2000,
    maxDiscount: 250,
    active: true,
    usageCount: 6,
  },
];

const CITY_COORDS: Record<string, {lat: number; lng: number}> = {
  sivakasi: {lat: 9.4533, lng: 77.8024},
  madurai: {lat: 9.9252, lng: 78.1198},
  'madurai airport': {lat: 9.8345, lng: 78.0934},
  virudhunagar: {lat: 9.5872, lng: 77.9514},
  kodaikanal: {lat: 10.2381, lng: 77.4892},
  trichy: {lat: 10.7905, lng: 78.7047},
  tiruchirappalli: {lat: 10.7905, lng: 78.7047},
  chennai: {lat: 13.0827, lng: 80.2707},
  'chennai airport': {lat: 12.9941, lng: 80.1709},
  coimbatore: {lat: 11.0168, lng: 76.9558},
  'coimbatore airport': {lat: 11.0300, lng: 77.0434},
  tirunelveli: {lat: 8.7139, lng: 77.7567},
  rameshwaram: {lat: 9.2876, lng: 79.3129},
  kanyakumari: {lat: 8.0883, lng: 77.5385},
  tuticorin: {lat: 8.7642, lng: 78.1348},
  thoothukudi: {lat: 8.7642, lng: 78.1348},
  tenkasi: {lat: 8.9598, lng: 77.3161},
  courtallam: {lat: 8.9341, lng: 77.2775},
  salem: {lat: 11.6643, lng: 78.1460},
  ooty: {lat: 11.4102, lng: 76.6950},
  bengaluru: {lat: 12.9716, lng: 77.5946},
  bangalore: {lat: 12.9716, lng: 77.5946},
  kochi: {lat: 9.9312, lng: 76.2673},
  munnar: {lat: 10.0889, lng: 77.0595},
  rajapalayam: {lat: 9.4525, lng: 77.5533},
  srivilliputhur: {lat: 9.5121, lng: 77.6339},
  sattur: {lat: 9.3547, lng: 77.9173},
  kovilpatti: {lat: 9.1714, lng: 77.8705},
  aruppukottai: {lat: 9.5085, lng: 78.0960},
  karaikudi: {lat: 10.0735, lng: 78.7732},
  dindigul: {lat: 10.3624, lng: 77.9695},
  palani: {lat: 10.4500, lng: 77.5200},
  theni: {lat: 10.0104, lng: 77.4768},
  pollachi: {lat: 10.6609, lng: 77.0048},
  erode: {lat: 11.3410, lng: 77.7172},
  tiruppur: {lat: 11.1085, lng: 77.3411},
  karur: {lat: 10.9601, lng: 78.0766},
  namakkal: {lat: 11.2189, lng: 78.1674},
  thanjavur: {lat: 10.7870, lng: 79.1378},
  kumbakonam: {lat: 10.9617, lng: 79.3881},
  velankanni: {lat: 10.6819, lng: 79.8437},
  nagapattinam: {lat: 10.7672, lng: 79.8449},
  pondicherry: {lat: 11.9416, lng: 79.8083},
  puducherry: {lat: 11.9416, lng: 79.8083},
  vellore: {lat: 12.9165, lng: 79.1325},
  kanchipuram: {lat: 12.8342, lng: 79.7036},
  mahabalipuram: {lat: 12.6208, lng: 80.1945},
  hosur: {lat: 12.7409, lng: 77.8253},
  nagercoil: {lat: 8.1833, lng: 77.4119},
  marthandam: {lat: 8.3084, lng: 77.2244},
  tiruchendur: {lat: 8.4966, lng: 78.1268},
  pudukottai: {lat: 10.3797, lng: 78.8208},
  villupuram: {lat: 11.9401, lng: 79.4861},
  tiruvannamalai: {lat: 12.2253, lng: 79.0747},
  cuddalore: {lat: 11.7480, lng: 79.7714},
  yercaud: {lat: 11.7748, lng: 78.2097},
  valparai: {lat: 10.3270, lng: 76.9554},
  thekkady: {lat: 9.6031, lng: 77.1615},
  trivandrum: {lat: 8.5241, lng: 76.9366},
  tirupati: {lat: 13.6288, lng: 79.4192},
  mysuru: {lat: 12.2958, lng: 76.6394},
  mysore: {lat: 12.2958, lng: 76.6394},
  hyderabad: {lat: 17.3850, lng: 78.4867},
};

function haversineRoadEstimate(a: {lat: number; lng: number}, b: {lat: number; lng: number}): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const c =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  const straightKm = R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
  const factor = straightKm > 250 ? 1.17 : straightKm > 80 ? 1.22 : 1.26;
  return Math.max(8, Math.round(straightKm * factor));
}

async function geocodePlace(query: string): Promise<{lat: number; lng: number; label: string} | null> {
  const clean = query.trim().toLowerCase();
  if (!clean) return null;
  if (CITY_COORDS[clean]) {
    return {...CITY_COORDS[clean], label: query.trim()};
  }
  const keyMatch = Object.keys(CITY_COORDS).find(
    (k) => clean.length >= 3 && (k.startsWith(clean) || clean.includes(k)),
  );
  if (keyMatch) {
    return {...CITY_COORDS[keyMatch], label: query.trim()};
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2800);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {'User-Agent': 'TravelsGoDemo/1.0'},
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const arr = (await res.json()) as Array<{lat: string; lon: string; display_name: string}>;
    if (arr.length > 0) {
      return {
        lat: Number(arr[0].lat),
        lng: Number(arr[0].lon),
        label: arr[0].display_name.split(',')[0],
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function resolveDrivingDistance(
  from: string,
  to: string,
): Promise<{
  distanceKm: number;
  etaMinutes: number;
  source: 'osrm' | 'haversine' | 'fallback';
  fromLat?: number;
  fromLng?: number;
  toLat?: number;
  toLng?: number;
}> {
  if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
    return {distanceKm: 12, etaMinutes: 25, source: 'fallback'};
  }

  const [a, b] = await Promise.all([geocodePlace(from), geocodePlace(to)]);
  if (!a || !b) {
    return {distanceKm: 70, etaMinutes: 85, source: 'fallback'};
  }

  // Try real road routing via OSRM
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2800);
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=false`;
    const res = await fetch(osrmUrl, {signal: controller.signal});
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{distance: number; duration: number}>;
      };
      const route = data.routes?.[0];
      if (route && route.distance > 0) {
        return {
          distanceKm: Math.max(5, Math.round(route.distance / 1000)),
          etaMinutes: Math.max(15, Math.round(route.duration / 60)),
          source: 'osrm',
          fromLat: a.lat,
          fromLng: a.lng,
          toLat: b.lat,
          toLng: b.lng,
        };
      }
    }
  } catch {
    // Fall back to Haversine road estimate using resolved coordinates
  }

  const km = haversineRoadEstimate(a, b);
  return {
    distanceKm: km,
    etaMinutes: Math.max(20, Math.round((km / (km > 200 ? 58 : 48)) * 60)),
    source: 'haversine',
    fromLat: a.lat,
    fromLng: a.lng,
    toLat: b.lat,
    toLng: b.lng,
  };
}

function buildSeedData(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    customers: [
      {
        id: 'CUST-101',
        name: 'Arun Kumar',
        phone: '+91 98765 43210',
        email: 'arun@travelsgo.demo',
        password: 'demo123',
        defaultPickup: 'Sivakasi',
        emergencyContactName: 'Lakshmi Arun',
        emergencyContactPhone: '+91 98765 43299',
        autoShareLocation: true,
        createdAt: now,
      },
      {
        id: 'CUST-102',
        name: 'Priya Sundar',
        phone: '+91 98765 12345',
        email: 'priya@travelsgo.demo',
        password: 'demo123',
        defaultPickup: 'Sivakasi',
        emergencyContactName: 'Sundar R',
        emergencyContactPhone: '+91 98421 12345',
        autoShareLocation: true,
        createdAt: now,
      },
    ],
    vehicles: [
      {
        id: 'TG-V01',
        registrationNumber: 'TN 67 AB 4410',
        name: 'Swift Dzire VXi',
        type: 'Sedan',
        year: 2024,
        seats: 4,
        pricePerKm: 12,
        baseFare: 300,
        fuelType: 'Petrol',
        ac: true,
        luggageCapacity: '3 medium suitcases',
        features: ['Dual AC', 'Fastag', 'GPS Tracker', 'USB Charging'],
        description: 'Compact, fuel-efficient sedan ideal for airport transfers and city rides.',
        imageUrl: '/src/assets/images/fleet_sedan_1796276072378.jpg',
        status: 'Assigned',
        currentRoute: 'Virudhunagar → Trichy',
        lastLocationText: 'Parked at Virudhunagar Hub',
        liveProgress: 0,
      },
      {
        id: 'TG-V02',
        registrationNumber: 'TN 67 AB 1234',
        name: 'Innova Crysta GX',
        type: 'SUV / MUV',
        year: 2025,
        seats: 7,
        pricePerKm: 18,
        baseFare: 500,
        fuelType: 'Diesel',
        ac: true,
        luggageCapacity: '6 large bags',
        features: ['Captain Seats', 'Roof Carrier', 'Dual Zone AC', 'First-Aid Kit'],
        description: 'Flagship 7-seater family MPV with plush captain seats for highway comfort.',
        imageUrl: '/src/assets/images/fleet_suv_1796276072850.jpg',
        status: 'On Trip',
        currentRoute: 'Sivakasi → Madurai Airport',
        lastLocationText: 'Kappalur Toll Plaza, NH-44',
        liveProgress: 58,
      },
      {
        id: 'TG-V03',
        registrationNumber: 'TN 58 CK 8890',
        name: 'Force Tempo Traveller 14',
        type: 'Traveller Van',
        year: 2023,
        seats: 14,
        pricePerKm: 25,
        baseFare: 750,
        fuelType: 'Diesel',
        ac: true,
        luggageCapacity: '14 bags + rear boot',
        features: ['Pushback Seats', 'LED TV', 'Individual AC Vents', 'PA Mic'],
        description: 'Spacious 14-seater group van designed for hill stations and family pilgrimages.',
        imageUrl: '/src/assets/images/fleet_traveller_1796276073210.jpg',
        status: 'Available',
        currentRoute: 'Idle at Sivakasi Yard',
        lastLocationText: 'Sivakasi Main Depot',
        liveProgress: 0,
      },
      {
        id: 'TG-V04',
        registrationNumber: 'TN 59 EV 9001',
        name: 'Force Urbania Luxury',
        type: 'Executive Van',
        year: 2026,
        seats: 17,
        pricePerKm: 32,
        baseFare: 950,
        fuelType: 'Diesel',
        ac: true,
        luggageCapacity: '18 bags',
        features: ['Reclining Lounge', 'Panoramic Glass', 'Ambient Lighting', 'Air Suspension'],
        description: 'Next-gen executive touring van with whisper-quiet cabin for corporate & VIP groups.',
        imageUrl: '/src/assets/images/fleet_urbania_1796276073127.jpg',
        status: 'Available',
        currentRoute: 'Idle at Madurai Bay',
        lastLocationText: 'Madurai Bypass Hub',
        liveProgress: 0,
      },
    ],
    drivers: [
      {
        id: 'DRV-101',
        name: 'Ramesh Kumar',
        phone: '+91 94431 22110',
        username: 'ramesh',
        password: '1234',
        licenseNumber: 'TN67 20160004821',
        aadhaarNumber: '4829 7710 9234',
        panNumber: 'ABCPR4821K',
        bankAccountNumber: '623401998812',
        bankIfsc: 'SBIN0001245',
        bankName: 'State Bank of India',
        assignedVehicleId: 'TG-V02',
        perTripSalary: 900,
        completionBonus: 300,
        availability: 'On Trip',
        walletBalance: 4250,
        totalEarned: 18450,
        totalWithdrawn: 14200,
        tripsCompleted: 14,
        totalDistanceKm: 1380,
        joinedDate: '14 Mar 2024',
      },
      {
        id: 'DRV-102',
        name: 'Murugan Pandian',
        phone: '+91 94432 55890',
        username: 'murugan',
        password: '1234',
        licenseNumber: 'TN58 20180011294',
        aadhaarNumber: '7712 4409 3182',
        panNumber: 'BHMPM7712Q',
        bankAccountNumber: '908812340911',
        bankIfsc: 'IOBA0000412',
        bankName: 'Indian Overseas Bank',
        assignedVehicleId: 'TG-V01',
        perTripSalary: 750,
        completionBonus: 250,
        availability: 'Waiting',
        walletBalance: 2950,
        totalEarned: 11950,
        totalWithdrawn: 9000,
        tripsCompleted: 11,
        totalDistanceKm: 980,
        joinedDate: '02 Jul 2024',
      },
      {
        id: 'DRV-103',
        name: 'Suresh Raj',
        phone: '+91 94439 88120',
        username: 'suresh',
        password: '1234',
        licenseNumber: 'TN67 20200009142',
        aadhaarNumber: '6601 8832 1049',
        bankAccountNumber: '331900214590',
        bankIfsc: 'HDFC0001820',
        bankName: 'HDFC Bank',
        assignedVehicleId: 'TG-V03',
        perTripSalary: 1100,
        completionBonus: 350,
        availability: 'Free',
        walletBalance: 1850,
        totalEarned: 7850,
        totalWithdrawn: 6000,
        tripsCompleted: 6,
        totalDistanceKm: 720,
        joinedDate: '19 Jan 2025',
      },
    ],
    bookings: [
      {
        id: 'TG-2408',
        customerId: 'CUST-101',
        customerName: 'Arun Kumar',
        customerPhone: '+91 98765 43210',
        from: 'Sivakasi',
        to: 'Madurai Airport',
        distanceKm: 68,
        billableKm: 68,
        date: '2026-12-03',
        pickupTime: '06:30',
        endPickupTime: '08:15',
        passengers: 5,
        tripType: 'One way',
        vehicleId: 'TG-V02',
        vehicleName: 'Innova Crysta GX',
        vehicleNumber: 'TN 67 AB 1234',
        ratePerKm: 18,
        estimatedAmount: 1724,
        specialPersons: ['Senior Citizen'],
        specialRequirements: 'Front captain seat reserved for grandfather; 4 airport bags.',
        status: 'On Trip',
        driverId: 'DRV-101',
        driverName: 'Ramesh Kumar',
        driverPhone: '+91 94431 22110',
        otp: '4821',
        driverAccepted: true,
        liveProgress: 58,
        currentLocation: 'Kappalur Toll Plaza, NH-44 · 58%',
        familySharingEnabled: true,
        salaryCredited: false,
        createdAt: now,
      },
      {
        id: 'TG-2409',
        customerId: 'CUST-102',
        customerName: 'Priya Sundar',
        customerPhone: '+91 98765 12345',
        from: 'Sivakasi',
        to: 'Kodaikanal',
        distanceKm: 158,
        billableKm: 316,
        date: '2026-12-04',
        pickupTime: '05:00',
        endPickupTime: '21:30',
        passengers: 10,
        tripType: 'Two way',
        vehicleId: 'TG-V03',
        vehicleName: 'Force Tempo Traveller 14',
        vehicleNumber: 'TN 58 CK 8890',
        ratePerKm: 25,
        estimatedAmount: 9000,
        specialPersons: ['Child Seat', 'Extra Luggage'],
        specialRequirements: 'Two children under 5; halt at Batlagundu for breakfast.',
        status: 'Pending',
        driverId: null,
        driverName: 'Awaiting assignment',
        driverPhone: '',
        otp: '',
        driverAccepted: false,
        liveProgress: 0,
        currentLocation: 'Pending Super Admin dispatch',
        familySharingEnabled: true,
        salaryCredited: false,
        createdAt: now,
      },
      {
        id: 'TG-2410',
        customerId: 'CUST-101',
        customerName: 'Arun Kumar',
        customerPhone: '+91 98765 43210',
        from: 'Virudhunagar',
        to: 'Trichy',
        distanceKm: 184,
        billableKm: 184,
        date: '2026-12-05',
        pickupTime: '08:00',
        endPickupTime: '12:00',
        passengers: 3,
        tripType: 'One way',
        vehicleId: 'TG-V01',
        vehicleName: 'Swift Dzire VXi',
        vehicleNumber: 'TN 67 AB 4410',
        ratePerKm: 12,
        estimatedAmount: 2508,
        specialPersons: ['VIP / Business'],
        specialRequirements: 'Direct drop at Trichy Junction Main Entrance.',
        status: 'Waiting Driver',
        driverId: 'DRV-102',
        driverName: 'Murugan Pandian',
        driverPhone: '+91 94432 55890',
        otp: '1568',
        driverAccepted: false,
        liveProgress: 0,
        currentLocation: 'Waiting driver confirmation',
        familySharingEnabled: true,
        salaryCredited: false,
        createdAt: now,
      },
      {
        id: 'TG-2405',
        customerId: 'CUST-102',
        customerName: 'Priya Sundar',
        customerPhone: '+91 98765 12345',
        from: 'Madurai',
        to: 'Rameshwaram',
        distanceKm: 173,
        billableKm: 173,
        date: '2026-12-01',
        pickupTime: '06:00',
        endPickupTime: '10:30',
        passengers: 6,
        tripType: 'One way',
        vehicleId: 'TG-V02',
        vehicleName: 'Innova Crysta GX',
        vehicleNumber: 'TN 67 AB 1234',
        ratePerKm: 18,
        estimatedAmount: 3614,
        specialPersons: ['Wheelchair Assist'],
        specialRequirements: 'Drop at East Temple Gate ramp.',
        status: 'Completed',
        driverId: 'DRV-101',
        driverName: 'Ramesh Kumar',
        driverPhone: '+91 94431 22110',
        otp: '9042',
        driverAccepted: true,
        liveProgress: 100,
        currentLocation: 'Completed at Rameshwaram',
        familySharingEnabled: false,
        salaryCredited: true,
        createdAt: now,
      },
    ],
    walletTransactions: [
      {
        id: 'WTX-8801',
        driverId: 'DRV-101',
        bookingId: 'TG-2405',
        type: 'Trip Salary',
        amount: 900,
        description: 'Trip pay · Madurai → Rameshwaram (TG-2405)',
        timestamp: '01 Dec 2026, 10:42 AM',
      },
      {
        id: 'WTX-8802',
        driverId: 'DRV-101',
        bookingId: 'TG-2405',
        type: 'Completion Bonus',
        amount: 300,
        description: 'On-time safe completion bonus (TG-2405)',
        timestamp: '01 Dec 2026, 10:42 AM',
      },
      {
        id: 'WTX-8790',
        driverId: 'DRV-101',
        type: 'Withdrawal',
        amount: -3500,
        description: 'Transferred to SBI ****8812',
        bankRef: 'IMPS-99482104',
        timestamp: '29 Nov 2026, 05:15 PM',
      },
      {
        id: 'WTX-8785',
        driverId: 'DRV-102',
        bookingId: 'TG-2402',
        type: 'Trip Salary',
        amount: 750,
        description: 'Trip pay · Sivakasi → Tirunelveli',
        timestamp: '30 Nov 2026, 03:10 PM',
      },
    ],
    notifications: [
      {
        id: 'NOTIF-1',
        role: 'Customer',
        targetId: 'CUST-101',
        title: 'Trip TG-2408 is live',
        message: 'Driver Ramesh Kumar (TN 67 AB 1234) is en route to Madurai Airport.',
        bookingId: 'TG-2408',
        read: false,
        createdAt: now,
      },
      {
        id: 'NOTIF-2',
        role: 'Customer',
        targetId: 'CUST-101',
        title: 'Driver assigned for TG-2410',
        message: 'Murugan Pandian assigned. Your 4-digit pickup OTP is 1568.',
        bookingId: 'TG-2410',
        read: false,
        createdAt: now,
      },
      {
        id: 'NOTIF-3',
        role: 'Admin',
        title: 'New trip request TG-2409',
        message: 'Priya Sundar requested Force Tempo Traveller (Sivakasi → Kodaikanal).',
        bookingId: 'TG-2409',
        read: false,
        createdAt: now,
      },
      {
        id: 'NOTIF-4',
        role: 'Driver',
        targetId: 'DRV-102',
        title: 'Waiting trip assigned: TG-2410',
        message: 'Virudhunagar → Trichy on 2026-12-05. Confirm or request reassign if delayed.',
        bookingId: 'TG-2410',
        read: false,
        createdAt: now,
      },
    ],
    rentalPackages: DEFAULT_RENTAL_PACKAGES.map((p) => ({...p})),
    coupons: DEFAULT_COUPONS.map((c) => ({...c})),
    ownerVehicleRequests: [
      {
        id: 'OVR-301',
        customerId: 'CUST-102',
        ownerName: 'Priya Sundar',
        ownerPhone: '+91 98765 12345',
        ownerEmail: 'priya@travelsgo.demo',
        vehicleName: 'Hyundai Aura SX CNG',
        registrationNumber: 'TN 67 CD 7721',
        vehicleType: 'Sedan',
        year: 2024,
        seats: 4,
        fuelType: 'CNG',
        photoUrl: '/src/assets/images/fleet_sedan_1796276072378.jpg',
        city: 'Sivakasi',
        expectedMonthlyRent: 28000,
        queryMessage: 'Well-maintained 2024 Aura available for monthly rental attachment. Single owner, full insurance.',
        documents: {
          rcBook: true,
          insurance: true,
          permit: true,
          fitnessCert: false,
          puc: true,
        },
        status: 'Pending Review',
        totalPaidToOwner: 0,
        createdAt: now,
      },
      {
        id: 'OVR-300',
        customerId: 'CUST-101',
        ownerName: 'Arun Kumar',
        ownerPhone: '+91 98765 43210',
        ownerEmail: 'arun@travelsgo.demo',
        vehicleName: 'Force Urbania Luxury',
        registrationNumber: 'TN 59 EV 9001',
        vehicleType: 'Executive Van',
        year: 2026,
        seats: 17,
        fuelType: 'Diesel',
        photoUrl: '/src/assets/images/fleet_urbania_1796276073127.jpg',
        city: 'Madurai',
        expectedMonthlyRent: 65000,
        agreedMonthlyRent: 62000,
        queryMessage: 'Executive 17-seater van ready for corporate & pilgrimage rental fleet.',
        documents: {
          rcBook: true,
          insurance: true,
          permit: true,
          fitnessCert: true,
          puc: true,
        },
        documentsVerified: true,
        conditionNotes: 'Excellent cabin condition, tyres 95%, all RC/Permit/FC verified.',
        status: 'Accepted',
        adminMessage: 'Vehicle inspected and attached to fleet as TG-V04. Monthly rent ₹62,000.',
        attachedVehicleId: 'TG-V04',
        totalPaidToOwner: 35000,
        acceptedAt: now,
        createdAt: now,
      },
    ],
    ownerPayouts: [
      {
        id: 'OPAY-101',
        requestId: 'OVR-300',
        vehicleId: 'TG-V04',
        ownerName: 'Arun Kumar',
        monthLabel: 'Nov 2026',
        amount: 35000,
        paymentMode: 'Bank Transfer',
        reference: 'NEFT-8841203',
        note: 'Advance monthly lease settlement',
        paidAt: '01 Dec 2026, 11:20 AM',
      },
    ],
    sosAlerts: [],
    settings: {...DEFAULT_SETTINGS},
  };
}

function loadDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed.settings) {
      parsed.settings = {...DEFAULT_SETTINGS};
    } else {
      parsed.settings = {...DEFAULT_SETTINGS, ...parsed.settings};
    }
    if (!Array.isArray(parsed.rentalPackages) || parsed.rentalPackages.length === 0) {
      parsed.rentalPackages = DEFAULT_RENTAL_PACKAGES.map((p) => ({...p}));
    }
    if (!Array.isArray(parsed.coupons)) {
      parsed.coupons = DEFAULT_COUPONS.map((c) => ({...c}));
    }
    if (!Array.isArray(parsed.ownerVehicleRequests)) {
      parsed.ownerVehicleRequests = buildSeedData().ownerVehicleRequests || [];
    }
    if (!Array.isArray(parsed.ownerPayouts)) {
      parsed.ownerPayouts = buildSeedData().ownerPayouts || [];
    }
    if (!Array.isArray(parsed.sosAlerts)) {
      parsed.sosAlerts = [];
    }
    return parsed;
  } catch {
    const seed = buildSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function sanitizeState(db: DatabaseSchema) {
  const {adminPassword: _ap, ...safeSettings} = {...DEFAULT_SETTINGS, ...(db.settings || {})};
  return {
    customers: db.customers.map(({password: _p, ...rest}) => rest),
    vehicles: db.vehicles,
    drivers: db.drivers.map(({password: _p, ...rest}) => rest),
    bookings: db.bookings,
    walletTransactions: db.walletTransactions,
    notifications: db.notifications,
    rentalPackages: db.rentalPackages || [],
    coupons: db.coupons || [],
    ownerVehicleRequests: db.ownerVehicleRequests || [],
    ownerPayouts: db.ownerPayouts || [],
    sosAlerts: db.sosAlerts || [],
    settings: safeSettings,
  };
}

function addNotification(
  db: DatabaseSchema,
  n: Omit<NotificationRecord, 'id' | 'read' | 'createdAt'>,
) {
  db.notifications.unshift({
    ...n,
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 60) {
    db.notifications = db.notifications.slice(0, 60);
  }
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

async function startServer() {
  const app = express();
  app.use(express.json({limit: '10mb'}));

  // Gentle live progress ticker for active On Trip bookings
  setInterval(() => {
    const db = loadDb();
    if (!db.settings?.liveSimulationEnabled) return;
    let changed = false;
    for (const b of db.bookings) {
      if (b.status === 'On Trip' && b.liveProgress < 96) {
        b.liveProgress = Math.min(96, b.liveProgress + 2);
        b.currentLocation =
          b.liveProgress < 35
            ? `Leaving ${b.from} corridor · ${b.liveProgress}%`
            : b.liveProgress < 75
              ? `En route to ${b.to} on highway · ${b.liveProgress}%`
              : `Approaching ${b.to} drop point · ${b.liveProgress}%`;
        const veh = db.vehicles.find((v) => v.id === b.vehicleId);
        if (veh) {
          veh.liveProgress = b.liveProgress;
          veh.lastLocationText = b.currentLocation;
          veh.currentRoute = `${b.from} → ${b.to}`;
        }
        changed = true;
      }
    }
    if (changed) saveDb(db);
  }, 5000);

  app.get('/api/state', (_req, res) => {
    const db = loadDb();
    res.json(sanitizeState(db));
  });

  app.get('/api/distance', async (req, res) => {
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    if (!from || !to) {
      res.status(400).json({error: 'Both from and to are required.'});
      return;
    }
    const result = await resolveDrivingDistance(from, to);
    res.json(result);
  });

  app.patch('/api/settings', (req, res) => {
    const body = req.body ?? {};
    const db = loadDb();
    db.settings = {
      ...db.settings,
      companyName: body.companyName ? String(body.companyName).trim() : db.settings.companyName,
      supportPhone: body.supportPhone ? String(body.supportPhone).trim() : db.settings.supportPhone,
      supportEmail: body.supportEmail ? String(body.supportEmail).trim() : db.settings.supportEmail,
      supportWebsite:
        body.supportWebsite !== undefined
          ? String(body.supportWebsite).trim()
          : db.settings.supportWebsite,
      officeAddress:
        body.officeAddress !== undefined
          ? String(body.officeAddress).trim()
          : db.settings.officeAddress,
      twoWayDriverAllowance:
        body.twoWayDriverAllowance != null
          ? Math.max(0, Number(body.twoWayDriverAllowance))
          : db.settings.twoWayDriverAllowance,
      defaultExtraKmCharge:
        body.defaultExtraKmCharge != null
          ? Math.max(0, Number(body.defaultExtraKmCharge))
          : db.settings.defaultExtraKmCharge,
      defaultExtraHourCharge:
        body.defaultExtraHourCharge != null
          ? Math.max(0, Number(body.defaultExtraHourCharge))
          : db.settings.defaultExtraHourCharge,
      platformCommissionPercent:
        body.platformCommissionPercent != null
          ? Math.min(50, Math.max(0, Number(body.platformCommissionPercent)))
          : db.settings.platformCommissionPercent,
      defaultRequireDriverAccept:
        typeof body.defaultRequireDriverAccept === 'boolean'
          ? body.defaultRequireDriverAccept
          : db.settings.defaultRequireDriverAccept,
      liveSimulationEnabled:
        typeof body.liveSimulationEnabled === 'boolean'
          ? body.liveSimulationEnabled
          : db.settings.liveSimulationEnabled,
      adminPassword:
        body.adminPassword && String(body.adminPassword).trim().length >= 3
          ? String(body.adminPassword).trim()
          : db.settings.adminPassword,
      themeId: body.themeId ? String(body.themeId).trim() : db.settings.themeId,
      customAccentColor: body.customAccentColor
        ? String(body.customAccentColor).trim()
        : db.settings.customAccentColor,
    };
    saveDb(db);
    res.json({state: sanitizeState(db)});
  });

  app.post('/api/auth/signup', (req, res) => {
    const {name, phone, email, password} = req.body ?? {};
    if (!name?.trim() || !phone?.trim() || !password?.trim()) {
      res.status(400).json({error: 'Name, phone number, and password are required.'});
      return;
    }
    const db = loadDb();
    const existing = db.customers.find(
      (c) =>
        c.phone.replace(/\s+/g, '') === String(phone).replace(/\s+/g, '') ||
        (email && c.email.toLowerCase() === String(email).trim().toLowerCase()),
    );
    if (existing) {
      res.status(409).json({error: 'An account with this phone or email already exists.'});
      return;
    }
    const newCustomer: CustomerRecord = {
      id: `CUST-${101 + db.customers.length}`,
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email || `${phone.replace(/\D/g, '')}@travelsgo.customer`).trim(),
      password: String(password),
      defaultPickup: 'Sivakasi',
      autoShareLocation: true,
      createdAt: new Date().toISOString(),
    };
    db.customers.unshift(newCustomer);
    saveDb(db);
    const {password: _p, ...safeCustomer} = newCustomer;
    res.json({user: safeCustomer, state: sanitizeState(db)});
  });

  app.post('/api/auth/login', (req, res) => {
    const {role, identifier, password} = req.body ?? {};
    const db = loadDb();

    if (role === 'Admin') {
      const validPass = db.settings?.adminPassword || 'admin123';
      if (
        (identifier === 'admin' || identifier === 'admin@travelsgo.in') &&
        (password === validPass || password === '1234')
      ) {
        res.json({
          user: {id: 'ADMIN-01', name: 'Super Admin', username: 'admin'},
          state: sanitizeState(db),
        });
        return;
      }
      res.status(401).json({error: 'Invalid Super Admin credentials. Demo: admin / admin123'});
      return;
    }

    if (role === 'Driver') {
      const driver = db.drivers.find(
        (d) =>
          d.username.toLowerCase() === String(identifier || '').trim().toLowerCase() &&
          d.password === String(password || ''),
      );
      if (!driver) {
        res.status(401).json({
          error: 'Invalid driver username or password. Credentials are created by Super Admin.',
        });
        return;
      }
      const {password: _p, ...safeDriver} = driver;
      res.json({user: safeDriver, state: sanitizeState(db)});
      return;
    }

    if (role === 'Customer') {
      const idNorm = String(identifier || '').trim().toLowerCase();
      const phoneNorm = idNorm.replace(/\s+/g, '');
      const cust = db.customers.find(
        (c) =>
          (c.email.toLowerCase() === idNorm ||
            c.phone.replace(/\s+/g, '').toLowerCase() === phoneNorm) &&
          c.password === String(password || ''),
      );
      if (!cust) {
        res.status(401).json({error: 'Invalid customer phone/email or password.'});
        return;
      }
      const {password: _p, ...safeCustomer} = cust;
      res.json({user: safeCustomer, state: sanitizeState(db)});
      return;
    }

    res.status(400).json({error: 'Unsupported role'});
  });

  app.post('/api/customers', (req, res) => {
    const b = req.body ?? {};
    if (!b.name?.trim() || !b.phone?.trim()) {
      res.status(400).json({error: 'Customer name and phone number are required.'});
      return;
    }
    const db = loadDb();
    const cleanPhone = String(b.phone).replace(/\s+/g, '');
    const cleanEmail = b.email
      ? String(b.email).trim().toLowerCase()
      : `${cleanPhone.replace(/\D/g, '') || Date.now()}@travelsgo.customer`;

    if (typeof b.id === 'string' && b.id.trim()) {
      const existingById = db.customers.find((c) => c.id === b.id.trim());
      if (existingById) {
        const {password: _p, ...safeCustomer} = existingById;
        res.json({customer: safeCustomer, state: sanitizeState(db)});
        return;
      }
    }

    const existing = db.customers.find(
      (c) =>
        c.phone.replace(/\s+/g, '') === cleanPhone ||
        (b.email && c.email.toLowerCase() === cleanEmail),
    );
    if (existing) {
      res.status(409).json({error: 'Customer with this phone or email already exists.'});
      return;
    }

    const newCustomer: CustomerRecord = {
      id: typeof b.id === 'string' && b.id.trim() ? b.id.trim() : `CUST-${101 + db.customers.length}`,
      name: String(b.name).trim(),
      phone: String(b.phone).trim(),
      email: cleanEmail,
      password: b.password && String(b.password).trim().length >= 3 ? String(b.password).trim() : 'demo123',
      defaultPickup: String(b.defaultPickup || 'Sivakasi').trim(),
      emergencyContactName: b.emergencyContactName ? String(b.emergencyContactName).trim() : undefined,
      emergencyContactPhone: b.emergencyContactPhone ? String(b.emergencyContactPhone).trim() : undefined,
      autoShareLocation: typeof b.autoShareLocation === 'boolean' ? b.autoShareLocation : true,
      createdAt: new Date().toISOString(),
    };
    db.customers.unshift(newCustomer);
    saveDb(db);
    const {password: _p, ...safeCustomer} = newCustomer;
    res.json({customer: safeCustomer, state: sanitizeState(db)});
  });

  app.patch('/api/customers/:id', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const cust = db.customers.find((c) => c.id === req.params.id);
    if (!cust) {
      res.status(404).json({error: 'Customer not found.'});
      return;
    }
    if (b.name !== undefined) {
      const nextName = String(b.name).trim();
      if (!nextName) {
        res.status(400).json({error: 'Customer name cannot be empty.'});
        return;
      }
      cust.name = nextName;
    }
    if (b.phone !== undefined) {
      const nextPhone = String(b.phone).trim();
      if (!nextPhone) {
        res.status(400).json({error: 'Phone number cannot be empty.'});
        return;
      }
      cust.phone = nextPhone;
    }
    if (b.email !== undefined) cust.email = String(b.email).trim();
    if (b.photoUrl !== undefined) {
      cust.photoUrl =
        typeof b.photoUrl === 'string' && b.photoUrl.trim().length > 0
          ? b.photoUrl.trim()
          : undefined;
    }
    if (b.defaultPickup !== undefined) cust.defaultPickup = String(b.defaultPickup).trim();
    if (b.emergencyContactName !== undefined)
      cust.emergencyContactName = String(b.emergencyContactName).trim();
    if (b.emergencyContactPhone !== undefined)
      cust.emergencyContactPhone = String(b.emergencyContactPhone).trim();
    if (typeof b.autoShareLocation === 'boolean')
      cust.autoShareLocation = b.autoShareLocation;
    if (b.password && String(b.password).trim().length >= 3)
      cust.password = String(b.password).trim();

    // Keep active (non-completed/cancelled) booking contact display in sync
    for (const bk of db.bookings) {
      if (bk.customerId === cust.id && bk.status !== 'Completed' && bk.status !== 'Cancelled') {
        bk.customerName = cust.name;
        bk.customerPhone = cust.phone;
      }
    }

    saveDb(db);
    const {password: _p, ...safeCustomer} = cust;
    res.json({user: safeCustomer, customer: safeCustomer, state: sanitizeState(db)});
  });

  app.patch('/api/drivers/:id', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const driver = db.drivers.find((d) => d.id === req.params.id);
    if (!driver) {
      res.status(404).json({error: 'Driver not found.'});
      return;
    }
    if (b.name !== undefined) {
      const nextName = String(b.name).trim();
      if (!nextName) {
        res.status(400).json({error: 'Driver name cannot be empty.'});
        return;
      }
      driver.name = nextName;
    }
    if (b.phone !== undefined) {
      const nextPhone = String(b.phone).trim();
      if (!nextPhone) {
        res.status(400).json({error: 'Driver phone number cannot be empty.'});
        return;
      }
      driver.phone = nextPhone;
    }
    if (b.username !== undefined) {
      const nextUser = String(b.username).trim().toLowerCase();
      if (!nextUser) {
        res.status(400).json({error: 'Driver username cannot be empty.'});
        return;
      }
      if (db.drivers.some((d) => d.id !== driver.id && d.username.toLowerCase() === nextUser)) {
        res.status(409).json({error: `Username "${nextUser}" is already taken.`});
        return;
      }
      driver.username = nextUser;
    }
    if (b.licenseNumber !== undefined) {
      const nextLic = String(b.licenseNumber).trim().toUpperCase();
      if (nextLic) driver.licenseNumber = nextLic;
    }
    if (b.aadhaarNumber !== undefined) {
      const nextAadhaar = String(b.aadhaarNumber).trim();
      if (nextAadhaar) driver.aadhaarNumber = nextAadhaar;
    }
    if (b.panNumber !== undefined) {
      const nextPan = String(b.panNumber).trim().toUpperCase();
      driver.panNumber = nextPan || undefined;
    }
    if (b.bankName !== undefined) driver.bankName = String(b.bankName).trim();
    if (b.bankAccountNumber !== undefined)
      driver.bankAccountNumber = String(b.bankAccountNumber).trim();
    if (b.bankIfsc !== undefined)
      driver.bankIfsc = String(b.bankIfsc).trim().toUpperCase();
    if (b.assignedVehicleId !== undefined && String(b.assignedVehicleId).trim()) {
      driver.assignedVehicleId = String(b.assignedVehicleId).trim();
    }
    if (b.perTripSalary !== undefined && Number.isFinite(Number(b.perTripSalary))) {
      driver.perTripSalary = Math.max(0, Number(b.perTripSalary));
    }
    if (b.completionBonus !== undefined && Number.isFinite(Number(b.completionBonus))) {
      driver.completionBonus = Math.max(0, Number(b.completionBonus));
    }
    if (b.photoUrl !== undefined) {
      driver.photoUrl =
        typeof b.photoUrl === 'string' && b.photoUrl.trim().length > 0
          ? b.photoUrl.trim()
          : undefined;
    }
    if (b.availability && ['Free', 'Offline'].includes(b.availability) && driver.availability !== 'On Trip') {
      driver.availability = b.availability;
    }
    if (b.password && String(b.password).trim().length >= 3) {
      driver.password = String(b.password).trim();
    }

    // Keep active booking driver display in sync
    for (const bk of db.bookings) {
      if (bk.driverId === driver.id && bk.status !== 'Completed' && bk.status !== 'Cancelled') {
        bk.driverName = driver.name;
        bk.driverPhone = driver.phone;
        bk.driverPhotoUrl = driver.photoUrl;
      }
    }

    saveDb(db);
    const {password: _p, ...safeDriver} = driver;
    res.json({driver: safeDriver, state: sanitizeState(db)});
  });

  app.post('/api/bookings', (req, res) => {
    const body = req.body ?? {};
    const db = loadDb();
    const vehicle = db.vehicles.find((v) => v.id === body.vehicleId);
    if (!vehicle) {
      res.status(400).json({error: 'Selected vehicle not found.'});
      return;
    }
    const bookingCategory: BookingRecord['bookingCategory'] =
      body.bookingCategory === 'Rental Package' ||
      body.bookingCategory === 'Outstation' ||
      body.bookingCategory === 'Airport' ||
      body.bookingCategory === 'City Ride'
        ? body.bookingCategory
        : 'Outstation';

    const distanceKm = Math.max(5, Number(body.distanceKm) || 50);
    const tripType = body.tripType === 'Two way' ? 'Two way' : 'One way';
    const billableKm =
      bookingCategory === 'Rental Package'
        ? distanceKm
        : tripType === 'Two way'
          ? distanceKm * 2
          : distanceKm;

    let subtotalAmount = 0;
    let rentalPackageLabel: string | undefined;
    let rentalPackageId: string | undefined;
    let extraKmCharge = db.settings.defaultExtraKmCharge ?? 14;
    let extraHourCharge = db.settings.defaultExtraHourCharge ?? 220;

    if (bookingCategory === 'Rental Package' && body.rentalPackageId) {
      const pkg = (db.rentalPackages || []).find((p) => p.id === body.rentalPackageId);
      if (pkg) {
        rentalPackageId = pkg.id;
        rentalPackageLabel = pkg.label;
        extraKmCharge = pkg.extraKmCharge;
        extraHourCharge = pkg.extraHourCharge;
        subtotalAmount =
          vehicle.type === 'Sedan'
            ? pkg.basePriceSedan
            : vehicle.type === 'SUV / MUV'
              ? pkg.basePriceSuv
              : pkg.basePriceVan;
      }
    }
    if (subtotalAmount <= 0) {
      const driverAllowance =
        tripType === 'Two way' ? (db.settings?.twoWayDriverAllowance ?? 350) : 0;
      subtotalAmount = vehicle.baseFare + billableKm * vehicle.pricePerKm + driverAllowance;
    }

    let discountAmount = 0;
    let appliedCouponCode: string | undefined;
    if (typeof body.couponCode === 'string' && body.couponCode.trim()) {
      const code = body.couponCode.trim().toUpperCase();
      const coupon = (db.coupons || []).find((c) => c.code.toUpperCase() === code && c.active);
      if (coupon && subtotalAmount >= coupon.minFare) {
        discountAmount =
          coupon.discountType === 'Percent'
            ? Math.min(coupon.maxDiscount, Math.round((subtotalAmount * coupon.discountValue) / 100))
            : Math.min(coupon.maxDiscount || coupon.discountValue, coupon.discountValue);
        appliedCouponCode = coupon.code;
        coupon.usageCount += 1;
      }
    }

    const estimatedAmount = Math.max(100, subtotalAmount - discountAmount);
    const commPct = db.settings.platformCommissionPercent ?? 12;
    const commissionAmount = Math.round((estimatedAmount * commPct) / 100);
    const paymentMethod: 'Cash' | 'Online' = body.paymentMethod === 'Online' ? 'Online' : 'Cash';
    const paymentStatus: 'Pending' | 'Paid' =
      paymentMethod === 'Online' && body.paymentStatus === 'Paid' ? 'Paid' : 'Pending';
    const todayStr = new Date().toISOString().slice(0, 10);
    const isAdvanceBooking = Boolean(body.date && String(body.date) > todayStr);

    const requestedId =
      typeof body.clientId === 'string' && /^TG-[A-Z0-9-]{3,20}$/i.test(body.clientId.trim())
        ? body.clientId.trim()
        : null;
    if (requestedId) {
      const existingBooking = db.bookings.find((b) => b.id === requestedId);
      if (existingBooking) {
        res.json({booking: existingBooking, state: sanitizeState(db)});
        return;
      }
    }

    const newBooking: BookingRecord = {
      id: requestedId || `TG-${2411 + db.bookings.length}`,
      customerId: body.customerId || 'CUST-101',
      customerName: body.customerName || 'Guest Customer',
      customerPhone: body.customerPhone || '+91 90000 00000',
      bookingCategory,
      airportDirection:
        bookingCategory === 'Airport'
          ? body.airportDirection === 'Pickup'
            ? 'Pickup'
            : 'Drop'
          : undefined,
      rentalPackageId,
      rentalPackageLabel,
      extraKmCharge,
      extraHourCharge,
      isAdvanceBooking,
      from: String(body.from || '').trim(),
      to:
        bookingCategory === 'Rental Package' && !String(body.to || '').trim()
          ? `Local (${rentalPackageLabel || 'Hourly Package'})`
          : String(body.to || '').trim(),
      distanceKm,
      billableKm,
      date: body.date || todayStr,
      pickupTime: body.pickupTime || '09:00',
      endPickupTime: body.endPickupTime || '18:00',
      passengers: Math.max(1, Number(body.passengers) || 1),
      tripType,
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      vehicleNumber: vehicle.registrationNumber,
      ratePerKm: vehicle.pricePerKm,
      subtotalAmount,
      couponCode: appliedCouponCode,
      discountAmount,
      commissionAmount,
      estimatedAmount,
      paymentMethod,
      paymentStatus,
      paymentRef: paymentStatus === 'Paid' ? `UPI-${Math.floor(10000000 + Math.random() * 89999999)}` : undefined,
      specialPersons: Array.isArray(body.specialPersons) ? body.specialPersons : [],
      specialRequirements: String(body.specialRequirements || ''),
      status: 'Pending',
      driverId: null,
      driverName: 'Awaiting assignment',
      driverPhone: '',
      otp: '',
      driverAccepted: false,
      liveProgress: 0,
      currentLocation: 'Pending Super Admin dispatch',
      familySharingEnabled:
        typeof body.familySharingEnabled === 'boolean' ? body.familySharingEnabled : true,
      salaryCredited: false,
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(newBooking);
    addNotification(db, {
      role: 'Admin',
      title: `New ${bookingCategory} booking ${newBooking.id}`,
      message: `${newBooking.customerName} booked ${vehicle.name} (${newBooking.from} → ${newBooking.to}, ₹${estimatedAmount}, ${paymentMethod}).`,
      bookingId: newBooking.id,
    });
    saveDb(db);
    res.json({booking: newBooking, state: sanitizeState(db)});
  });

  app.post('/api/bookings/:id/assign', (req, res) => {
    const {driverId, requireConfirmation, otp: clientOtp} = req.body ?? {};
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    const driver = db.drivers.find((d) => d.id === driverId);
    if (!booking || !driver) {
      res.status(404).json({error: 'Booking or driver not found.'});
      return;
    }

    if (booking.driverId && booking.driverId !== driver.id) {
      const oldDriver = db.drivers.find((d) => d.id === booking.driverId);
      if (oldDriver && oldDriver.availability !== 'On Trip') {
        oldDriver.availability = 'Free';
      }
    }

    const otp =
      typeof clientOtp === 'string' && /^\d{4}$/.test(clientOtp.trim())
        ? clientOtp.trim()
        : String(Math.floor(1000 + Math.random() * 9000));
    const waitMode =
      requireConfirmation !== undefined
        ? Boolean(requireConfirmation)
        : Boolean(db.settings?.defaultRequireDriverAccept);

    booking.driverId = driver.id;
    booking.driverName = driver.name;
    booking.driverPhone = driver.phone;
    booking.driverPhotoUrl = driver.photoUrl;
    booking.otp = otp;
    booking.driverAccepted = !waitMode;
    booking.reassignNote = undefined;
    booking.status = waitMode ? 'Waiting Driver' : 'Confirmed';
    booking.currentLocation = waitMode
      ? `Waiting ${driver.name} confirmation`
      : `Assigned to ${driver.name} · Ready for pickup OTP`;

    driver.availability = 'Waiting';

    const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
    if (veh && veh.status === 'Available') {
      veh.status = 'Assigned';
      veh.currentRoute = `${booking.from} → ${booking.to}`;
    }

    addNotification(db, {
      role: 'Customer',
      targetId: booking.customerId,
      title: `Driver assigned for ${booking.id}`,
      message: `${driver.name} (${booking.vehicleNumber}) assigned. Your pickup OTP is ${otp}.`,
      bookingId: booking.id,
    });
    addNotification(db, {
      role: 'Driver',
      targetId: driver.id,
      title: waitMode ? `Waiting trip assigned: ${booking.id}` : `Trip confirmed: ${booking.id}`,
      message: `${booking.from} → ${booking.to} on ${booking.date} at ${booking.pickupTime}.`,
      bookingId: booking.id,
    });

    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.post('/api/bookings/:id/driver-response', (req, res) => {
    const {action, reason} = req.body ?? {};
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    const driver = db.drivers.find((d) => d.id === booking.driverId);

    if (action === 'confirm') {
      booking.status = 'Confirmed';
      booking.driverAccepted = true;
      booking.currentLocation = `Confirmed by ${booking.driverName} · Ready for OTP`;
      addNotification(db, {
        role: 'Admin',
        title: `Driver accepted ${booking.id}`,
        message: `${booking.driverName} confirmed trip ${booking.from} → ${booking.to}.`,
        bookingId: booking.id,
      });
      addNotification(db, {
        role: 'Customer',
        targetId: booking.customerId,
        title: `${booking.driverName} is on the way`,
        message: `Your driver confirmed ${booking.id}. Share OTP ${booking.otp} at pickup.`,
        bookingId: booking.id,
      });
    } else if (action === 'cancel') {
      const prevDriverName = booking.driverName;
      if (driver) {
        driver.availability = 'Free';
      }
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh && veh.status === 'Assigned') {
        veh.status = 'Available';
      }
      booking.status = 'Pending';
      booking.driverId = null;
      booking.driverName = 'Awaiting reassignment';
      booking.driverPhone = '';
      booking.driverPhotoUrl = undefined;
      booking.driverAccepted = false;
      booking.otp = '';
      booking.reassignNote = reason || `Delayed / cancelled by ${prevDriverName}`;
      booking.currentLocation = 'Returned to Super Admin queue for reassignment';

      addNotification(db, {
        role: 'Admin',
        title: `Reassignment needed: ${booking.id}`,
        message: `${prevDriverName} declined due to delay. Please assign another free driver.`,
        bookingId: booking.id,
      });
    }

    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.post('/api/bookings/:id/verify-otp', (req, res) => {
    const {otp} = req.body ?? {};
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    if (!booking.otp || String(otp || '').trim() !== booking.otp) {
      res.status(400).json({error: 'Incorrect 4-digit customer OTP. Ask passenger to check their app.'});
      return;
    }
    booking.status = 'On Trip';
    booking.driverAccepted = true;
    booking.liveProgress = 12;
    booking.currentLocation = `Departed ${booking.from} · Live tracking active`;

    const driver = db.drivers.find((d) => d.id === booking.driverId);
    if (driver) driver.availability = 'On Trip';

    const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
    if (veh) {
      veh.status = 'On Trip';
      veh.currentRoute = `${booking.from} → ${booking.to}`;
      veh.lastLocationText = booking.currentLocation;
      veh.liveProgress = 12;
    }

    addNotification(db, {
      role: 'Customer',
      targetId: booking.customerId,
      title: `Trip ${booking.id} started`,
      message: 'OTP verified! Live location tracking and family link sharing are now active.',
      bookingId: booking.id,
    });
    addNotification(db, {
      role: 'Admin',
      title: `Trip ${booking.id} is On Trip`,
      message: `${booking.driverName} verified OTP and departed ${booking.from}.`,
      bookingId: booking.id,
    });

    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.post('/api/bookings/:id/progress', (req, res) => {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    const nextProgress = Math.min(98, (booking.liveProgress || 10) + 20);
    booking.liveProgress = nextProgress;
    booking.currentLocation = `En route ${booking.from} → ${booking.to} · ${nextProgress}%`;
    const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
    if (veh) {
      veh.liveProgress = nextProgress;
      veh.lastLocationText = booking.currentLocation;
    }
    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.post('/api/bookings/:id/complete', (req, res) => {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    booking.status = 'Completed';
    booking.liveProgress = 100;
    booking.currentLocation = `Completed at ${booking.to}`;

    const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
    if (veh) {
      veh.status = 'Available';
      veh.liveProgress = 0;
      veh.currentRoute = `Idle at ${booking.to}`;
      veh.lastLocationText = `Parked near ${booking.to}`;
    }

    const driver = db.drivers.find((d) => d.id === booking.driverId);
    if (driver) {
      const hasMore = db.bookings.some(
        (b) => b.driverId === driver.id && b.id !== booking.id && b.status === 'Waiting Driver',
      );
      driver.availability = hasMore ? 'Waiting' : 'Free';

      if (!booking.salaryCredited) {
        const pay = driver.perTripSalary;
        const bonus = driver.completionBonus;
        const nowStr = formatNowLabel();
        driver.walletBalance += pay + bonus;
        driver.totalEarned += pay + bonus;
        driver.tripsCompleted += 1;
        driver.totalDistanceKm += booking.billableKm;
        booking.salaryCredited = true;

        db.walletTransactions.unshift(
          {
            id: `WTX-${Date.now()}-B`,
            driverId: driver.id,
            bookingId: booking.id,
            type: 'Completion Bonus',
            amount: bonus,
            description: `Safe trip bonus · ${booking.from} → ${booking.to} (${booking.id})`,
            timestamp: nowStr,
          },
          {
            id: `WTX-${Date.now()}-S`,
            driverId: driver.id,
            bookingId: booking.id,
            type: 'Trip Salary',
            amount: pay,
            description: `Trip pay · ${booking.from} → ${booking.to} (${booking.id})`,
            timestamp: nowStr,
          },
        );

        addNotification(db, {
          role: 'Driver',
          targetId: driver.id,
          title: `₹${pay + bonus} credited to Wallet`,
          message: `Trip ${booking.id} completed! Salary ₹${pay} + Bonus ₹${bonus} added to wallet.`,
          bookingId: booking.id,
        });
      }
    }

    addNotification(db, {
      role: 'Customer',
      targetId: booking.customerId,
      title: `Trip ${booking.id} completed`,
      message: `Thank you for riding with FFIT CAB! Total fare: ₹${booking.estimatedAmount}.`,
      bookingId: booking.id,
    });
    addNotification(db, {
      role: 'Admin',
      title: `Trip ${booking.id} completed`,
      message: `${booking.driverName} completed ${booking.from} → ${booking.to}. Driver & vehicle now Free.`,
      bookingId: booking.id,
    });

    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.patch('/api/bookings/:id/sharing', (req, res) => {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    booking.familySharingEnabled = Boolean(req.body?.enabled);
    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  app.post('/api/vehicles', (req, res) => {
    const b = req.body ?? {};
    if (!b.name?.trim() || !b.registrationNumber?.trim()) {
      res.status(400).json({error: 'Vehicle name and registration number are required.'});
      return;
    }
    const db = loadDb();
    const id = b.id?.trim() || `TG-V0${db.vehicles.length + 1}`;
    if (db.vehicles.some((v) => v.id.toLowerCase() === id.toLowerCase())) {
      res.status(409).json({error: `Vehicle ID ${id} already exists.`});
      return;
    }
    const imageMap: Record<string, string> = {
      Sedan: '/src/assets/images/fleet_sedan_1796276072378.jpg',
      'SUV / MUV': '/src/assets/images/fleet_suv_1796276072850.jpg',
      'Traveller Van': '/src/assets/images/fleet_traveller_1796276073210.jpg',
      'Executive Van': '/src/assets/images/fleet_urbania_1796276073127.jpg',
    };
    const type = (b.type || 'SUV / MUV') as VehicleRecord['type'];
    const uploadedImage =
      typeof b.imageUrl === 'string' && b.imageUrl.trim().length > 0
        ? b.imageUrl.trim()
        : imageMap[type] || imageMap['SUV / MUV'];

    const vehicle: VehicleRecord = {
      id,
      registrationNumber: String(b.registrationNumber).trim().toUpperCase(),
      name: String(b.name).trim(),
      type,
      year: Number(b.year) || 2025,
      seats: Math.max(2, Number(b.seats) || 4),
      pricePerKm: Math.max(8, Number(b.pricePerKm) || 15),
      baseFare: Math.max(100, Number(b.baseFare) || 400),
      fuelType: b.fuelType || 'Diesel',
      ac: b.ac !== false,
      luggageCapacity: String(b.luggageCapacity || '4 bags'),
      features: Array.isArray(b.features)
        ? b.features
        : ['AC', 'GPS Tracking', 'First-Aid Kit'],
      description: String(
        b.description || 'Well-maintained touring vehicle registered with FFIT CAB.',
      ),
      imageUrl: uploadedImage,
      status: 'Available',
      currentRoute: 'Idle at Central Depot',
      lastLocationText: 'Sivakasi Main Yard',
      liveProgress: 0,
    };
    db.vehicles.push(vehicle);
    saveDb(db);
    res.json({vehicle, state: sanitizeState(db)});
  });

  app.patch('/api/vehicles/:id', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const vehicle = db.vehicles.find((v) => v.id === req.params.id);
    if (!vehicle) {
      res.status(404).json({error: 'Vehicle not found.'});
      return;
    }
    if (b.name !== undefined) {
      const nextName = String(b.name).trim();
      if (!nextName) {
        res.status(400).json({error: 'Vehicle name cannot be empty.'});
        return;
      }
      vehicle.name = nextName;
    }
    if (b.registrationNumber !== undefined) {
      const nextReg = String(b.registrationNumber).trim().toUpperCase();
      if (!nextReg) {
        res.status(400).json({error: 'Registration number cannot be empty.'});
        return;
      }
      vehicle.registrationNumber = nextReg;
    }
    if (
      b.type &&
      ['Sedan', 'SUV / MUV', 'Traveller Van', 'Executive Van'].includes(String(b.type))
    ) {
      vehicle.type = b.type as VehicleRecord['type'];
    }
    if (b.year !== undefined && Number.isFinite(Number(b.year))) {
      vehicle.year = Math.max(2000, Math.min(2035, Number(b.year)));
    }
    if (b.seats !== undefined && Number.isFinite(Number(b.seats))) {
      vehicle.seats = Math.max(2, Number(b.seats));
    }
    if (b.pricePerKm !== undefined && Number.isFinite(Number(b.pricePerKm))) {
      vehicle.pricePerKm = Math.max(1, Number(b.pricePerKm));
    }
    if (b.baseFare !== undefined && Number.isFinite(Number(b.baseFare))) {
      vehicle.baseFare = Math.max(0, Number(b.baseFare));
    }
    if (b.fuelType && ['Diesel', 'Petrol', 'CNG', 'EV'].includes(String(b.fuelType))) {
      vehicle.fuelType = b.fuelType as VehicleRecord['fuelType'];
    }
    if (typeof b.ac === 'boolean') vehicle.ac = b.ac;
    if (b.luggageCapacity !== undefined) vehicle.luggageCapacity = String(b.luggageCapacity).trim();
    if (b.description !== undefined) vehicle.description = String(b.description).trim();
    if (b.imageUrl !== undefined && typeof b.imageUrl === 'string' && b.imageUrl.trim()) {
      vehicle.imageUrl = b.imageUrl.trim();
    }
    if (
      b.status &&
      ['Available', 'Assigned', 'On Trip', 'Maintenance'].includes(String(b.status))
    ) {
      vehicle.status = b.status as VehicleRecord['status'];
    }

    // Keep active booking vehicle display in sync
    for (const bk of db.bookings) {
      if (bk.vehicleId === vehicle.id && bk.status !== 'Completed' && bk.status !== 'Cancelled') {
        bk.vehicleName = vehicle.name;
        bk.vehicleNumber = vehicle.registrationNumber;
      }
    }

    saveDb(db);
    res.json({vehicle, state: sanitizeState(db)});
  });

  app.get('/api/vehicles/lookup', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const db = loadDb();
    if (!q) {
      res.json({results: []});
      return;
    }
    const matched = db.vehicles.filter(
      (v) =>
        v.id.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
        v.name.toLowerCase().includes(q),
    );
    const enriched = matched.map((v) => {
      const activeTrip = db.bookings.find(
        (b) => b.vehicleId === v.id && (b.status === 'On Trip' || b.status === 'Confirmed'),
      );
      const assignedDriver = db.drivers.find((d) => d.assignedVehicleId === v.id);
      return {
        vehicle: v,
        activeTrip: activeTrip || null,
        assignedDriver: assignedDriver ? {...assignedDriver, password: ''} : null,
      };
    });
    res.json({results: enriched});
  });

  app.post('/api/drivers', (req, res) => {
    const b = req.body ?? {};
    if (
      !b.name?.trim() ||
      !b.phone?.trim() ||
      !b.username?.trim() ||
      !b.password?.trim() ||
      !b.licenseNumber?.trim() ||
      !b.aadhaarNumber?.trim() ||
      !b.bankAccountNumber?.trim()
    ) {
      res.status(400).json({
        error:
          'Name, phone, username, password, driving license, Aadhaar, and bank account are required.',
      });
      return;
    }
    const db = loadDb();
    if (
      db.drivers.some(
        (d) => d.username.toLowerCase() === String(b.username).trim().toLowerCase(),
      )
    ) {
      res.status(409).json({error: 'Driver username already exists.'});
      return;
    }
    const driver: DriverRecord = {
      id: typeof b.id === 'string' && b.id.trim() ? b.id.trim() : `DRV-${101 + db.drivers.length}`,
      name: String(b.name).trim(),
      phone: String(b.phone).trim(),
      username: String(b.username).trim().toLowerCase(),
      password: String(b.password),
      photoUrl: typeof b.photoUrl === 'string' && b.photoUrl.trim() ? b.photoUrl.trim() : undefined,
      licenseNumber: String(b.licenseNumber).trim().toUpperCase(),
      aadhaarNumber: String(b.aadhaarNumber).trim(),
      panNumber: b.panNumber ? String(b.panNumber).trim().toUpperCase() : undefined,
      bankAccountNumber: String(b.bankAccountNumber).trim(),
      bankIfsc: String(b.bankIfsc || 'SBIN0001001').trim().toUpperCase(),
      bankName: String(b.bankName || 'Primary Bank').trim(),
      assignedVehicleId: String(b.assignedVehicleId || db.vehicles[0]?.id || 'TG-V01'),
      perTripSalary: Math.max(200, Number(b.perTripSalary) || 850),
      completionBonus: Math.max(0, Number(b.completionBonus) || 250),
      availability: 'Free',
      walletBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      tripsCompleted: 0,
      totalDistanceKm: 0,
      joinedDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    db.drivers.push(driver);
    saveDb(db);
    const {password: _p, ...safeDriver} = driver;
    res.json({driver: safeDriver, state: sanitizeState(db)});
  });

  app.post('/api/drivers/:id/withdraw', (req, res) => {
    const amount = Number(req.body?.amount);
    const db = loadDb();
    const driver = db.drivers.find((d) => d.id === req.params.id);
    if (!driver) {
      res.status(404).json({error: 'Driver not found.'});
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({error: 'Enter a valid withdrawal amount.'});
      return;
    }
    if (amount > driver.walletBalance) {
      res.status(400).json({error: 'Withdrawal amount exceeds available wallet balance.'});
      return;
    }
    driver.walletBalance -= amount;
    driver.totalWithdrawn += amount;
    const bankSuffix = driver.bankAccountNumber.slice(-4);
    const ref = `IMPS-${Math.floor(10000000 + Math.random() * 89999999)}`;
    db.walletTransactions.unshift({
      id: `WTX-${Date.now()}`,
      driverId: driver.id,
      type: 'Withdrawal',
      amount: -amount,
      description: `Withdrawn to ${driver.bankName} ****${bankSuffix}`,
      bankRef: ref,
      timestamp: formatNowLabel(),
    });
    addNotification(db, {
      role: 'Admin',
      title: `Driver withdrawal: ${driver.name}`,
      message: `₹${amount} withdrawn to ${driver.bankName} ****${bankSuffix} (${ref}).`,
    });
    saveDb(db);
    const {password: _p, ...safeDriver} = driver;
    res.json({driver: safeDriver, state: sanitizeState(db)});
  });

  // Cancel booking (Customer or Admin)
  app.post('/api/bookings/:id/cancel', (req, res) => {
    const {reason, cancelledBy} = req.body ?? {};
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    if (booking.status === 'Completed' || booking.status === 'On Trip') {
      res.status(400).json({error: 'Cannot cancel an active or completed trip.'});
      return;
    }
    if (booking.driverId) {
      const driver = db.drivers.find((d) => d.id === booking.driverId);
      if (driver && driver.availability !== 'On Trip') driver.availability = 'Free';
    }
    const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
    if (veh && veh.status === 'Assigned') veh.status = 'Available';

    booking.status = 'Cancelled';
    booking.cancelReason = String(reason || 'Cancelled by user').trim();
    booking.cancelledBy = cancelledBy === 'Admin' ? 'Admin' : 'Customer';
    booking.cancelledAt = new Date().toISOString();
    booking.currentLocation = `Cancelled (${booking.cancelReason})`;

    addNotification(db, {
      role: 'Admin',
      title: `Booking ${booking.id} cancelled`,
      message: `${booking.cancelledBy} cancelled ${booking.from} → ${booking.to}. Reason: ${booking.cancelReason}.`,
      bookingId: booking.id,
    });
    if (booking.driverId) {
      addNotification(db, {
        role: 'Driver',
        targetId: booking.driverId,
        title: `Trip ${booking.id} cancelled`,
        message: `${booking.from} → ${booking.to} was cancelled. You are now Free.`,
        bookingId: booking.id,
      });
    }
    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  // Rate & review completed booking
  app.post('/api/bookings/:id/rate', (req, res) => {
    const {rating, comment} = req.body ?? {};
    const score = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    booking.rating = score;
    booking.reviewComment = String(comment || '').trim();
    booking.ratedAt = new Date().toISOString();

    if (booking.driverId) {
      const driver = db.drivers.find((d) => d.id === booking.driverId);
      if (driver) {
        const ratedTrips = db.bookings.filter(
          (b) => b.driverId === driver.id && typeof b.rating === 'number',
        );
        const total = ratedTrips.reduce((sum, b) => sum + (b.rating || 0), 0);
        driver.ratingCount = ratedTrips.length;
        driver.ratingAvg = ratedTrips.length > 0 ? Number((total / ratedTrips.length).toFixed(1)) : score;
      }
    }
    addNotification(db, {
      role: 'Admin',
      title: `New ${score}★ feedback for ${booking.id}`,
      message: `${booking.customerName} rated ${booking.driverName}: ${booking.reviewComment || 'Great trip!'}`,
      bookingId: booking.id,
    });
    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  // Mark booking payment status / method
  app.patch('/api/bookings/:id/payment', (req, res) => {
    const {paymentMethod, paymentStatus} = req.body ?? {};
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({error: 'Booking not found.'});
      return;
    }
    if (paymentMethod === 'Online' || paymentMethod === 'Cash') {
      booking.paymentMethod = paymentMethod;
    }
    if (paymentStatus === 'Paid' || paymentStatus === 'Pending') {
      booking.paymentStatus = paymentStatus;
      if (paymentStatus === 'Paid' && !booking.paymentRef) {
        booking.paymentRef =
          booking.paymentMethod === 'Online'
            ? `UPI-${Math.floor(10000000 + Math.random() * 89999999)}`
            : `CASH-${Math.floor(100000 + Math.random() * 899999)}`;
      }
    }
    saveDb(db);
    res.json({booking, state: sanitizeState(db)});
  });

  // Driver self-registration
  app.post('/api/auth/driver-signup', (req, res) => {
    const b = req.body ?? {};
    if (
      !b.name?.trim() ||
      !b.phone?.trim() ||
      !b.username?.trim() ||
      !b.password?.trim() ||
      !b.licenseNumber?.trim()
    ) {
      res.status(400).json({error: 'Name, phone, username, password, and license number are required.'});
      return;
    }
    const db = loadDb();
    const uname = String(b.username).trim().toLowerCase();
    if (db.drivers.some((d) => d.username.toLowerCase() === uname)) {
      res.status(409).json({error: 'Username is already taken. Choose another.'});
      return;
    }
    const newDriver: DriverRecord = {
      id: `DRV-${101 + db.drivers.length}`,
      name: String(b.name).trim(),
      phone: String(b.phone).trim(),
      username: uname,
      password: String(b.password),
      photoUrl: typeof b.photoUrl === 'string' && b.photoUrl.trim() ? b.photoUrl.trim() : undefined,
      licenseNumber: String(b.licenseNumber).trim().toUpperCase(),
      aadhaarNumber: String(b.aadhaarNumber || 'Pending KYC').trim(),
      bankAccountNumber: String(b.bankAccountNumber || '000000000000').trim(),
      bankIfsc: String(b.bankIfsc || 'SBIN0001001').trim().toUpperCase(),
      bankName: String(b.bankName || 'Primary Bank').trim(),
      assignedVehicleId: String(b.assignedVehicleId || db.vehicles[0]?.id || 'TG-V01'),
      perTripSalary: 850,
      completionBonus: 250,
      availability: 'Free',
      walletBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      tripsCompleted: 0,
      totalDistanceKm: 0,
      joinedDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    db.drivers.push(newDriver);
    addNotification(db, {
      role: 'Admin',
      title: `New driver registered: ${newDriver.name}`,
      message: `Phone ${newDriver.phone} · License ${newDriver.licenseNumber}. Verify KYC details.`,
    });
    saveDb(db);
    const {password: _p, ...safeDriver} = newDriver;
    res.json({user: safeDriver, state: sanitizeState(db)});
  });

  // SOS Emergency Alerts
  app.post('/api/sos', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const alert: SosAlertRecord = {
      id: `SOS-${Date.now().toString().slice(-5)}`,
      bookingId: b.bookingId ? String(b.bookingId) : undefined,
      customerId: String(b.customerId || 'CUST-101'),
      customerName: String(b.customerName || 'Customer'),
      customerPhone: String(b.customerPhone || ''),
      location: String(b.location || 'Live GPS coordinates shared'),
      message: String(b.message || 'Emergency assistance requested by passenger!'),
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    db.sosAlerts = [alert, ...(db.sosAlerts || [])];
    addNotification(db, {
      role: 'Admin',
      title: `SOS ALERT: ${alert.customerName}`,
      message: `${alert.customerPhone} · ${alert.location}. ${alert.message}`,
      bookingId: alert.bookingId,
    });
    saveDb(db);
    res.json({alert, state: sanitizeState(db)});
  });

  app.post('/api/sos/:id/resolve', (req, res) => {
    const db = loadDb();
    const alert = (db.sosAlerts || []).find((a) => a.id === req.params.id);
    if (!alert) {
      res.status(404).json({error: 'SOS alert not found.'});
      return;
    }
    alert.status = 'Resolved';
    alert.resolvedAt = new Date().toISOString();
    saveDb(db);
    res.json({alert, state: sanitizeState(db)});
  });

  // Rental Packages CRUD
  app.post('/api/rental-packages', (req, res) => {
    const b = req.body ?? {};
    if (!b.label?.trim()) {
      res.status(400).json({error: 'Package label is required.'});
      return;
    }
    const db = loadDb();
    const pkg: RentalPackageRecord = {
      id: `PKG-${Date.now().toString().slice(-5)}`,
      label: String(b.label).trim(),
      hours: Math.max(1, Number(b.hours) || 2),
      kmLimit: Math.max(5, Number(b.kmLimit) || 20),
      basePriceSedan: Math.max(100, Number(b.basePriceSedan) || 650),
      basePriceSuv: Math.max(100, Number(b.basePriceSuv) || 950),
      basePriceVan: Math.max(100, Number(b.basePriceVan) || 1450),
      extraKmCharge: Math.max(5, Number(b.extraKmCharge) || 14),
      extraHourCharge: Math.max(50, Number(b.extraHourCharge) || 200),
      active: true,
    };
    db.rentalPackages = [...(db.rentalPackages || []), pkg];
    saveDb(db);
    res.json({rentalPackage: pkg, state: sanitizeState(db)});
  });

  app.patch('/api/rental-packages/:id', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const pkg = (db.rentalPackages || []).find((p) => p.id === req.params.id);
    if (!pkg) {
      res.status(404).json({error: 'Package not found.'});
      return;
    }
    if (b.label) pkg.label = String(b.label).trim();
    if (b.hours != null) pkg.hours = Math.max(1, Number(b.hours));
    if (b.kmLimit != null) pkg.kmLimit = Math.max(5, Number(b.kmLimit));
    if (b.basePriceSedan != null) pkg.basePriceSedan = Math.max(100, Number(b.basePriceSedan));
    if (b.basePriceSuv != null) pkg.basePriceSuv = Math.max(100, Number(b.basePriceSuv));
    if (b.basePriceVan != null) pkg.basePriceVan = Math.max(100, Number(b.basePriceVan));
    if (b.extraKmCharge != null) pkg.extraKmCharge = Math.max(5, Number(b.extraKmCharge));
    if (b.extraHourCharge != null) pkg.extraHourCharge = Math.max(50, Number(b.extraHourCharge));
    if (typeof b.active === 'boolean') pkg.active = b.active;
    saveDb(db);
    res.json({rentalPackage: pkg, state: sanitizeState(db)});
  });

  app.delete('/api/rental-packages/:id', (req, res) => {
    const db = loadDb();
    db.rentalPackages = (db.rentalPackages || []).filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({state: sanitizeState(db)});
  });

  // Coupons CRUD
  app.post('/api/coupons', (req, res) => {
    const b = req.body ?? {};
    if (!b.code?.trim()) {
      res.status(400).json({error: 'Coupon code is required.'});
      return;
    }
    const db = loadDb();
    const code = String(b.code).trim().toUpperCase();
    if ((db.coupons || []).some((c) => c.code.toUpperCase() === code)) {
      res.status(409).json({error: `Coupon ${code} already exists.`});
      return;
    }
    const coupon: CouponOfferRecord = {
      id: `CPN-${Date.now().toString().slice(-5)}`,
      code,
      title: String(b.title || code).trim(),
      description: String(b.description || '').trim(),
      discountType: b.discountType === 'Percent' ? 'Percent' : 'Flat',
      discountValue: Math.max(1, Number(b.discountValue) || 100),
      minFare: Math.max(0, Number(b.minFare) || 500),
      maxDiscount: Math.max(1, Number(b.maxDiscount) || Number(b.discountValue) || 200),
      active: true,
      usageCount: 0,
    };
    db.coupons = [coupon, ...(db.coupons || [])];
    saveDb(db);
    res.json({coupon, state: sanitizeState(db)});
  });

  app.patch('/api/coupons/:id', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const coupon = (db.coupons || []).find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({error: 'Coupon not found.'});
      return;
    }
    if (typeof b.active === 'boolean') coupon.active = b.active;
    if (b.title) coupon.title = String(b.title).trim();
    if (b.description !== undefined) coupon.description = String(b.description).trim();
    if (b.discountValue != null) coupon.discountValue = Math.max(1, Number(b.discountValue));
    saveDb(db);
    res.json({coupon, state: sanitizeState(db)});
  });

  app.delete('/api/coupons/:id', (req, res) => {
    const db = loadDb();
    db.coupons = (db.coupons || []).filter((c) => c.id !== req.params.id);
    saveDb(db);
    res.json({state: sanitizeState(db)});
  });

  // Owner Vehicle Rental Requests (Customer offers own vehicle to company for monthly rent)
  app.post('/api/owner-requests', (req, res) => {
    const b = req.body ?? {};
    if (!b.ownerName?.trim() || !b.ownerPhone?.trim() || !b.vehicleName?.trim() || !b.registrationNumber?.trim()) {
      res.status(400).json({error: 'Owner name, contact number, vehicle name, and registration number are required.'});
      return;
    }
    const db = loadDb();
    const imageMap: Record<string, string> = {
      Sedan: '/src/assets/images/fleet_sedan_1796276072378.jpg',
      'SUV / MUV': '/src/assets/images/fleet_suv_1796276072850.jpg',
      'Traveller Van': '/src/assets/images/fleet_traveller_1796276073210.jpg',
      'Executive Van': '/src/assets/images/fleet_urbania_1796276073127.jpg',
    };
    const vType = (b.vehicleType || 'Sedan') as VehicleRecord['type'];
    const docs = b.documents || {};
    const request: OwnerVehicleRequestRecord = {
      id: `OVR-${301 + (db.ownerVehicleRequests?.length || 0)}`,
      customerId: String(b.customerId || 'CUST-101'),
      ownerName: String(b.ownerName).trim(),
      ownerPhone: String(b.ownerPhone).trim(),
      ownerEmail: String(b.ownerEmail || '').trim(),
      vehicleName: String(b.vehicleName).trim(),
      registrationNumber: String(b.registrationNumber).trim().toUpperCase(),
      vehicleType: vType,
      year: Number(b.year) || 2024,
      seats: Math.max(2, Number(b.seats) || 4),
      fuelType: b.fuelType || 'Diesel',
      photoUrl:
        typeof b.photoUrl === 'string' && b.photoUrl.trim()
          ? b.photoUrl.trim()
          : imageMap[vType] || imageMap.Sedan,
      city: String(b.city || 'Sivakasi').trim(),
      expectedMonthlyRent: Math.max(5000, Number(b.expectedMonthlyRent) || 25000),
      queryMessage: String(
        b.queryMessage || 'Offering my vehicle for monthly rental attachment with your travels company.',
      ).trim(),
      documents: {
        rcBook: Boolean(docs.rcBook),
        insurance: Boolean(docs.insurance),
        permit: Boolean(docs.permit),
        fitnessCert: Boolean(docs.fitnessCert),
        puc: Boolean(docs.puc),
      },
      status: 'Pending Review',
      totalPaidToOwner: 0,
      createdAt: new Date().toISOString(),
    };

    db.ownerVehicleRequests = [request, ...(db.ownerVehicleRequests || [])];
    addNotification(db, {
      role: 'Admin',
      title: `New Vehicle Rental Request ${request.id}`,
      message: `${request.ownerName} (${request.ownerPhone}) offered ${request.vehicleName} (${request.registrationNumber}) for ₹${request.expectedMonthlyRent}/month.`,
    });
    saveDb(db);
    res.json({request, state: sanitizeState(db)});
  });

  app.post('/api/owner-requests/:id/respond', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const request = (db.ownerVehicleRequests || []).find((r) => r.id === req.params.id);
    if (!request) {
      res.status(404).json({error: 'Vehicle rental request not found.'});
      return;
    }

    const status = b.status as OwnerVehicleRequestRecord['status'];
    if (!['Bring to Office', 'Inspector Coming', 'Accepted', 'Rejected'].includes(status)) {
      res.status(400).json({error: 'Invalid response status.'});
      return;
    }

    request.status = status;
    if (b.adminMessage !== undefined) request.adminMessage = String(b.adminMessage).trim();
    if (b.inspectionDate !== undefined) request.inspectionDate = String(b.inspectionDate).trim();
    if (b.inspectorName !== undefined) request.inspectorName = String(b.inspectorName).trim();
    if (b.inspectorPhone !== undefined) request.inspectorPhone = String(b.inspectorPhone).trim();
    if (b.officeAddress !== undefined) request.officeAddress = String(b.officeAddress).trim();
    if (b.conditionNotes !== undefined) request.conditionNotes = String(b.conditionNotes).trim();
    if (typeof b.documentsVerified === 'boolean') request.documentsVerified = b.documentsVerified;

    if (status === 'Accepted') {
      const agreed = Math.max(5000, Number(b.agreedMonthlyRent) || request.expectedMonthlyRent);
      request.agreedMonthlyRent = agreed;
      request.documentsVerified = true;
      request.acceptedAt = new Date().toISOString();

      if (!request.attachedVehicleId) {
        const newVid = `TG-V${String(db.vehicles.length + 1).padStart(2, '0')}`;
        const rateByType: Record<VehicleRecord['type'], {rate: number; base: number}> = {
          Sedan: {rate: 12, base: 300},
          'SUV / MUV': {rate: 18, base: 500},
          'Traveller Van': {rate: 25, base: 750},
          'Executive Van': {rate: 32, base: 950},
        };
        const rates = rateByType[request.vehicleType] || rateByType.Sedan;
        const newVeh: VehicleRecord = {
          id: newVid,
          registrationNumber: request.registrationNumber,
          name: request.vehicleName,
          type: request.vehicleType,
          year: request.year,
          seats: request.seats,
          pricePerKm: Number(b.pricePerKm) || rates.rate,
          baseFare: Number(b.baseFare) || rates.base,
          fuelType: request.fuelType,
          ac: true,
          luggageCapacity: request.seats >= 12 ? '12+ bags' : '4 bags',
          features: ['AC', 'GPS Tracking', 'Verified Owner Vehicle'],
          description: `Owner-attached ${request.vehicleName} leased from ${request.ownerName} (${request.city}).`,
          imageUrl: request.photoUrl,
          status: 'Available',
          currentRoute: `Attached at ${request.city} Hub`,
          lastLocationText: `${request.city} Depot`,
          liveProgress: 0,
          ownershipType: 'Owner Attached',
          ownerName: request.ownerName,
          ownerPhone: request.ownerPhone,
          monthlyRent: agreed,
          rentalRequestId: request.id,
        };
        db.vehicles.push(newVeh);
        request.attachedVehicleId = newVid;
      }
    }

    const customerMsg =
      status === 'Bring to Office'
        ? `Please bring ${request.vehicleName} to ${request.officeAddress || db.settings.officeAddress} on ${request.inspectionDate || 'scheduled date'}. ${request.adminMessage || ''}`
        : status === 'Inspector Coming'
          ? `Inspector ${request.inspectorName || 'from our team'} (${request.inspectorPhone || db.settings.supportPhone}) will visit on ${request.inspectionDate || 'soon'} to inspect ${request.vehicleName}.`
          : status === 'Accepted'
            ? `Approved! ${request.vehicleName} is attached to our fleet as ${request.attachedVehicleId} at ₹${request.agreedMonthlyRent}/month.`
            : `Request declined. ${request.adminMessage || 'Vehicle did not match current fleet requirement.'}`;

    addNotification(db, {
      role: 'Customer',
      targetId: request.customerId,
      title: `Vehicle Request ${request.id}: ${status}`,
      message: customerMsg,
    });
    saveDb(db);
    res.json({request, state: sanitizeState(db)});
  });

  app.post('/api/owner-requests/:id/payout', (req, res) => {
    const b = req.body ?? {};
    const db = loadDb();
    const request = (db.ownerVehicleRequests || []).find((r) => r.id === req.params.id);
    if (!request) {
      res.status(404).json({error: 'Vehicle rental request not found.'});
      return;
    }
    const amount = Number(b.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({error: 'Enter a valid payout amount.'});
      return;
    }
    const payout: OwnerPayoutRecord = {
      id: `OPAY-${Date.now().toString().slice(-5)}`,
      requestId: request.id,
      vehicleId: request.attachedVehicleId,
      ownerName: request.ownerName,
      monthLabel: String(
        b.monthLabel ||
          new Date().toLocaleDateString('en-IN', {month: 'short', year: 'numeric'}),
      ),
      amount,
      paymentMode:
        b.paymentMode === 'UPI' || b.paymentMode === 'Cash' ? b.paymentMode : 'Bank Transfer',
      reference: String(b.reference || `PAY-${Math.floor(1000000 + Math.random() * 8999999)}`).trim(),
      note: b.note ? String(b.note).trim() : undefined,
      paidAt: formatNowLabel(),
    };
    request.totalPaidToOwner = (request.totalPaidToOwner || 0) + amount;
    db.ownerPayouts = [payout, ...(db.ownerPayouts || [])];

    addNotification(db, {
      role: 'Customer',
      targetId: request.customerId,
      title: `Monthly rental payout: ₹${amount}`,
      message: `Paid ₹${amount} (${payout.monthLabel}, ${payout.paymentMode} · ${payout.reference}) for ${request.vehicleName}.`,
    });
    saveDb(db);
    res.json({payout, request, state: sanitizeState(db)});
  });

  // Broadcast notification from Admin
  app.post('/api/notifications/broadcast', (req, res) => {
    const {role, title, message} = req.body ?? {};
    if (!title?.trim() || !message?.trim()) {
      res.status(400).json({error: 'Title and message are required.'});
      return;
    }
    const db = loadDb();
    const targetRoles: Array<'Customer' | 'Driver' | 'Admin'> =
      role === 'All'
        ? ['Customer', 'Driver']
        : role === 'Driver'
          ? ['Driver']
          : ['Customer'];
    for (const r of targetRoles) {
      addNotification(db, {
        role: r,
        title: String(title).trim(),
        message: String(message).trim(),
      });
    }
    saveDb(db);
    res.json({state: sanitizeState(db)});
  });

  app.post('/api/notifications/read', (req, res) => {
    const {role} = req.body ?? {};
    const db = loadDb();
    for (const n of db.notifications) {
      if (!role || n.role === role) n.read = true;
    }
    saveDb(db);
    res.json({state: sanitizeState(db)});
  });

  app.post('/api/demo/reset', (_req, res) => {
    const seed = buildSeedData();
    saveDb(seed);
    res.json({state: sanitizeState(seed)});
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FFIT CAB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
