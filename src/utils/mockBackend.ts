import type {
  AppNotification,
  AppStatePayload,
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
  WalletTransaction,
} from '../types';
import {calculateRouteEstimate} from './geo';
import fleetSedanImg from '../assets/images/fleet_sedan_1796276072378.jpg';
import fleetSuvImg from '../assets/images/fleet_suv_1796276072850.jpg';
import fleetTravellerImg from '../assets/images/fleet_traveller_1796276073210.jpg';
import fleetUrbaniaImg from '../assets/images/fleet_urbania_1796276073127.jpg';

const LEGACY_ASSET_MAP: Record<string, string> = {
  '/src/assets/images/fleet_sedan_1796276072378.jpg': fleetSedanImg,
  '/src/assets/images/fleet_suv_1796276072850.jpg': fleetSuvImg,
  '/src/assets/images/fleet_traveller_1796276073210.jpg': fleetTravellerImg,
  '/src/assets/images/fleet_urbania_1796276073127.jpg': fleetUrbaniaImg,
};

function normalizeAssetUrl(url?: string): string {
  if (!url) return '';
  if (LEGACY_ASSET_MAP[url]) return LEGACY_ASSET_MAP[url];
  if (url.startsWith('/src/assets/')) return `.${url}`;
  return url;
}

const STORAGE_KEY = 'ffit_cab_demo_db_v1';

interface StoredCustomer extends CustomerUser {
  password?: string;
}

interface StoredDriver extends Driver {
  password?: string;
}

interface StoredSettings extends CompanySettings {
  adminPassword?: string;
}

interface LocalDatabase {
  customers: StoredCustomer[];
  vehicles: Vehicle[];
  drivers: StoredDriver[];
  bookings: Booking[];
  walletTransactions: WalletTransaction[];
  notifications: AppNotification[];
  settings: StoredSettings;
  rentalPackages: RentalPackage[];
  coupons: CouponOffer[];
  ownerVehicleRequests: OwnerVehicleRequest[];
  ownerPayouts: OwnerPayoutRecord[];
  sosAlerts: SosAlert[];
}

function nowLabel(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function makeSeedDb(): LocalDatabase {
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
        createdAt: '2026-12-09T06:40:51.184Z',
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
        createdAt: '2026-12-09T06:40:51.184Z',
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
        description:
          'Compact, fuel-efficient sedan ideal for airport transfers and city rides.',
        imageUrl: fleetSedanImg,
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
        description:
          'Flagship 7-seater family MPV with plush captain seats for highway comfort.',
        imageUrl: fleetSuvImg,
        status: 'On Trip',
        currentRoute: 'Sivakasi → Madurai Airport',
        lastLocationText: 'Approaching Madurai Airport drop point · 96%',
        liveProgress: 96,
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
        description:
          'Spacious 14-seater group van designed for hill stations and family pilgrimages.',
        imageUrl: fleetTravellerImg,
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
        features: [
          'Reclining Lounge',
          'Panoramic Glass',
          'Ambient Lighting',
          'Air Suspension',
        ],
        description:
          'Next-gen executive touring van with whisper-quiet cabin for corporate & VIP groups.',
        imageUrl: fleetUrbaniaImg,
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
        id: 'TG-15836',
        customerId: 'CUST-101',
        customerName: 'Arun Kumar',
        customerPhone: '+91 98765 43210',
        bookingCategory: 'Airport',
        airportDirection: 'Drop',
        extraKmCharge: 14,
        extraHourCharge: 220,
        isAdvanceBooking: false,
        from: 'Sivakasi',
        to: 'Madurai Airport',
        distanceKm: 67,
        billableKm: 67,
        date: '2026-12-05',
        pickupTime: '09:00',
        endPickupTime: '17:30',
        passengers: 4,
        tripType: 'One way',
        vehicleId: 'TG-V01',
        vehicleName: 'Swift Dzire VXi',
        vehicleNumber: 'TN 67 AB 4410',
        ratePerKm: 12,
        subtotalAmount: 1104,
        discountAmount: 0,
        commissionAmount: 132,
        estimatedAmount: 1104,
        paymentMethod: 'Online',
        paymentStatus: 'Paid',
        paymentRef: 'UPI-82514239',
        specialPersons: [],
        specialRequirements: '',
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
        createdAt: '2026-12-30T07:26:55.843Z',
      },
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
        liveProgress: 96,
        currentLocation: 'Approaching Madurai Airport drop point · 96%',
        familySharingEnabled: true,
        salaryCredited: false,
        createdAt: '2026-12-09T06:40:51.184Z',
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
        createdAt: '2026-12-09T06:40:51.184Z',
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
        createdAt: '2026-12-09T06:40:51.184Z',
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
        createdAt: '2026-12-09T06:40:51.184Z',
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
        role: 'Admin',
        title: 'New Airport booking TG-15836',
        message:
          'Arun Kumar booked Swift Dzire VXi (Sivakasi → Madurai Airport, ₹1104, Online).',
        bookingId: 'TG-15836',
        id: 'NOTIF-1798615615844-114',
        read: false,
        createdAt: '2026-12-30T07:26:55.844Z',
      },
      {
        id: 'NOTIF-1',
        role: 'Customer',
        targetId: 'CUST-101',
        title: 'Trip TG-2408 is live',
        message:
          'Driver Ramesh Kumar (TN 67 AB 1234) is en route to Madurai Airport.',
        bookingId: 'TG-2408',
        read: false,
        createdAt: '2026-12-09T06:40:51.184Z',
      },
      {
        id: 'NOTIF-2',
        role: 'Customer',
        targetId: 'CUST-101',
        title: 'Driver assigned for TG-2410',
        message: 'Murugan Pandian assigned. Your 4-digit pickup OTP is 1568.',
        bookingId: 'TG-2410',
        read: false,
        createdAt: '2026-12-09T06:40:51.184Z',
      },
      {
        id: 'NOTIF-3',
        role: 'Admin',
        title: 'New trip request TG-2409',
        message: 'Priya Sundar requested Force Tempo Traveller (Sivakasi → Kodaikanal).',
        bookingId: 'TG-2409',
        read: false,
        createdAt: '2026-12-09T06:40:51.184Z',
      },
      {
        id: 'NOTIF-4',
        role: 'Driver',
        targetId: 'DRV-102',
        title: 'Waiting trip assigned: TG-2410',
        message:
          'Virudhunagar → Trichy on 2026-12-05. Confirm or request reassign if delayed.',
        bookingId: 'TG-2410',
        read: false,
        createdAt: '2026-12-09T06:40:51.184Z',
      },
    ],
    settings: {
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
      themeId: 'ocean',
      customAccentColor: '#0284C7',
    },
    rentalPackages: [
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
    ],
    coupons: [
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
    ],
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
        photoUrl: fleetSedanImg,
        city: 'Sivakasi',
        expectedMonthlyRent: 28000,
        queryMessage:
          'Well-maintained 2024 Aura available for monthly rental attachment. Single owner, full insurance.',
        documents: {
          rcBook: true,
          insurance: true,
          permit: true,
          fitnessCert: false,
          puc: true,
        },
        status: 'Pending Review',
        totalPaidToOwner: 0,
        createdAt: '2026-12-30T07:25:42.865Z',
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
        photoUrl: fleetUrbaniaImg,
        city: 'Madurai',
        expectedMonthlyRent: 65000,
        agreedMonthlyRent: 62000,
        queryMessage:
          'Executive 17-seater van ready for corporate & pilgrimage rental fleet.',
        documents: {
          rcBook: true,
          insurance: true,
          permit: true,
          fitnessCert: true,
          puc: true,
        },
        documentsVerified: true,
        conditionNotes:
          'Excellent cabin condition, tyres 95%, all RC/Permit/FC verified.',
        status: 'Accepted',
        adminMessage:
          'Vehicle inspected and attached to fleet as TG-V04. Monthly rent ₹62,000.',
        attachedVehicleId: 'TG-V04',
        totalPaidToOwner: 35000,
        acceptedAt: '2026-12-30T07:25:42.865Z',
        createdAt: '2026-12-30T07:25:42.865Z',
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
  };
}

let cachedDb: LocalDatabase | null = null;

function loadDb(): LocalDatabase {
  if (cachedDb) return cachedDb;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (parsed && Array.isArray(parsed.vehicles) && Array.isArray(parsed.drivers)) {
        parsed.vehicles = parsed.vehicles.map((v) => ({
          ...v,
          imageUrl: normalizeAssetUrl(v.imageUrl),
        }));
        if (Array.isArray(parsed.ownerVehicleRequests)) {
          parsed.ownerVehicleRequests = parsed.ownerVehicleRequests.map((r) => ({
            ...r,
            photoUrl: r.photoUrl ? normalizeAssetUrl(r.photoUrl) : r.photoUrl,
          }));
        }
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch {
    // Corrupt localStorage fallback to seed
  }
  cachedDb = makeSeedDb();
  saveDb(cachedDb);
  return cachedDb;
}

function saveDb(db: LocalDatabase): void {
  cachedDb = db;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors (e.g., very large uploaded base64 photo)
  }
}

function sanitizeCustomer(c: StoredCustomer): CustomerUser {
  const {password: _pw, ...safe} = c;
  return safe;
}

function sanitizeDriver(d: StoredDriver): Driver {
  const {password: _pw, ...safe} = d;
  return safe;
}

function sanitizeState(db: LocalDatabase): AppStatePayload {
  const {adminPassword: _apw, ...safeSettings} = db.settings;
  return {
    customers: db.customers.map(sanitizeCustomer),
    vehicles: db.vehicles.map((v) => ({...v})),
    drivers: db.drivers.map(sanitizeDriver),
    bookings: db.bookings.map((b) => ({...b})),
    walletTransactions: db.walletTransactions.map((w) => ({...w})),
    notifications: db.notifications.map((n) => ({...n})),
    settings: safeSettings,
    rentalPackages: db.rentalPackages.map((p) => ({...p})),
    coupons: db.coupons.map((c) => ({...c})),
    ownerVehicleRequests: db.ownerVehicleRequests.map((r) => ({...r})),
    ownerPayouts: db.ownerPayouts.map((p) => ({...p})),
    sosAlerts: db.sosAlerts.map((s) => ({...s})),
  };
}

function addNotif(
  db: LocalDatabase,
  n: Omit<AppNotification, 'id' | 'read' | 'createdAt'>,
) {
  db.notifications.unshift({
    ...n,
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function randomOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function getLocalState(): AppStatePayload {
  return sanitizeState(loadDb());
}

export function resetLocalDb(): AppStatePayload {
  const fresh = makeSeedDb();
  saveDb(fresh);
  return sanitizeState(fresh);
}

export function getLocalDistance(from: string, to: string) {
  const est = calculateRouteEstimate(from, to);
  return {
    distanceKm: est.distanceKm,
    etaMinutes: est.etaMinutes,
    source: 'local',
    fromLat: est.fromPoint.lat,
    fromLng: est.fromPoint.lng,
    toLat: est.toPoint.lat,
    toLng: est.toPoint.lng,
  };
}

export interface LocalApiResult {
  ok: boolean;
  status: number;
  data?: any;
  error?: string;
}

export function localApiRequest(
  rawUrl: string,
  method: string,
  rawBody?: Record<string, unknown>,
): LocalApiResult {
  const db = loadDb();
  const body = (rawBody || {}) as Record<string, any>;
  const path = rawUrl.split('?')[0];
  const m = method.toUpperCase();

  // State & reset
  if (m === 'GET' && path === '/api/state') {
    return {ok: true, status: 200, data: sanitizeState(db)};
  }
  if (m === 'POST' && path === '/api/demo/reset') {
    return {ok: true, status: 200, data: {state: resetLocalDb()}};
  }
  if (m === 'GET' && path === '/api/distance') {
    const qs = new URLSearchParams(rawUrl.split('?')[1] || '');
    return {
      ok: true,
      status: 200,
      data: getLocalDistance(qs.get('from') || '', qs.get('to') || ''),
    };
  }

  // Auth
  if (m === 'POST' && path === '/api/auth/login') {
    const role = body.role;
    const idRaw = String(body.identifier || '').trim().toLowerCase();
    const idDigits = idRaw.replace(/\D/g, '');
    const pw = String(body.password || '');

    if (role === 'Admin') {
      const adminPw = db.settings.adminPassword || 'admin123';
      if (pw === adminPw || (idRaw === 'admin' && pw === 'admin123')) {
        return {ok: true, status: 200, data: {user: {id: 'ADMIN', name: 'Super Admin'}}};
      }
      return {ok: false, status: 401, error: 'Invalid Super Admin password.'};
    }

    if (role === 'Driver') {
      const drv = db.drivers.find(
        (d) =>
          d.username.toLowerCase() === idRaw ||
          d.phone.replace(/\D/g, '') === idDigits ||
          d.id.toLowerCase() === idRaw,
      );
      if (!drv) return {ok: false, status: 404, error: 'Driver account not found.'};
      if (drv.password && drv.password !== pw) {
        return {ok: false, status: 401, error: 'Incorrect password.'};
      }
      return {ok: true, status: 200, data: {user: sanitizeDriver(drv)}};
    }

    // Customer
    const cust = db.customers.find(
      (c) =>
        c.email.toLowerCase() === idRaw ||
        (idDigits.length >= 6 && c.phone.replace(/\D/g, '').endsWith(idDigits.slice(-10))) ||
        c.id.toLowerCase() === idRaw,
    );
    if (!cust) return {ok: false, status: 404, error: 'Customer account not found.'};
    if (cust.password && cust.password !== pw) {
      return {ok: false, status: 401, error: 'Incorrect password.'};
    }
    return {ok: true, status: 200, data: {user: sanitizeCustomer(cust)}};
  }

  if (m === 'POST' && path === '/api/auth/signup') {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || 'demo123');
    if (!name || !phone) {
      return {ok: false, status: 400, error: 'Name and phone are required.'};
    }
    if (email && db.customers.some((c) => c.email.toLowerCase() === email)) {
      return {ok: false, status: 409, error: 'Email already registered.'};
    }
    const newCust: StoredCustomer = {
      id: `CUST-${101 + db.customers.length + Math.floor(Math.random() * 50)}`,
      name,
      phone,
      email: email || `${phone.replace(/\D/g, '')}@ffitcab.demo`,
      password,
      defaultPickup: 'Sivakasi',
      autoShareLocation: true,
      createdAt: new Date().toISOString(),
    };
    db.customers.unshift(newCust);
    saveDb(db);
    return {
      ok: true,
      status: 201,
      data: {user: sanitizeCustomer(newCust), state: sanitizeState(db)},
    };
  }

  if (m === 'POST' && path === '/api/auth/driver-signup') {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const username = String(body.username || '').trim().toLowerCase();
    if (!name || !phone || !username) {
      return {ok: false, status: 400, error: 'Name, phone, and username are required.'};
    }
    if (db.drivers.some((d) => d.username.toLowerCase() === username)) {
      return {ok: false, status: 409, error: 'Username already taken.'};
    }
    const newDrv: StoredDriver = {
      id: `DRV-${101 + db.drivers.length + Math.floor(Math.random() * 50)}`,
      name,
      phone,
      username,
      password: String(body.password || '1234'),
      licenseNumber: String(body.licenseNumber || 'TN67 202600001').toUpperCase(),
      aadhaarNumber: String(body.aadhaarNumber || ''),
      bankAccountNumber: String(body.bankAccountNumber || ''),
      bankIfsc: 'SBIN0001001',
      bankName: 'Primary Bank',
      assignedVehicleId: db.vehicles[0]?.id || 'TG-V01',
      perTripSalary: 800,
      completionBonus: 250,
      availability: 'Free',
      walletBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      tripsCompleted: 0,
      totalDistanceKm: 0,
      joinedDate: nowLabel().split(',')[0],
    };
    db.drivers.push(newDrv);
    saveDb(db);
    return {
      ok: true,
      status: 201,
      data: {user: sanitizeDriver(newDrv), state: sanitizeState(db)},
    };
  }

  // Bookings
  if (m === 'POST' && path === '/api/bookings') {
    const veh = db.vehicles.find((v) => v.id === body.vehicleId) || db.vehicles[0];
    const distanceKm = Math.max(5, Number(body.distanceKm) || 50);
    const tripType = body.tripType === 'Two way' ? 'Two way' : 'One way';
    const billableKm = tripType === 'Two way' ? distanceKm * 2 : distanceKm;
    const allowance =
      tripType === 'Two way' ? db.settings.twoWayDriverAllowance || 350 : 0;

    let subtotalAmount = veh ? veh.baseFare + billableKm * veh.pricePerKm + allowance : 1200;
    let packageLabel: string | undefined;
    if (body.bookingCategory === 'Rental' && body.rentalPackageId) {
      const pkg = db.rentalPackages.find((p) => p.id === body.rentalPackageId);
      if (pkg && veh) {
        packageLabel = pkg.label;
        subtotalAmount =
          veh.type.includes('Van')
            ? pkg.basePriceVan
            : veh.type.includes('SUV')
              ? pkg.basePriceSuv
              : pkg.basePriceSedan;
      }
    }

    let discountAmount = 0;
    let couponCode: string | undefined;
    if (body.couponCode) {
      const cpn = db.coupons.find(
        (c) => c.active && c.code.toUpperCase() === String(body.couponCode).toUpperCase(),
      );
      if (cpn && subtotalAmount >= cpn.minFare) {
        couponCode = cpn.code;
        discountAmount =
          cpn.discountType === 'Percent'
            ? Math.min(cpn.maxDiscount, Math.round((subtotalAmount * cpn.discountValue) / 100))
            : Math.min(cpn.maxDiscount, cpn.discountValue);
        cpn.usageCount += 1;
      }
    }

    const estimatedAmount = Math.max(100, subtotalAmount - discountAmount);
    const commissionPct = db.settings.platformCommissionPercent || 12;
    const commissionAmount = Math.round((estimatedAmount * commissionPct) / 100);
    const paymentMethod = body.paymentMethod === 'Online' ? 'Online' : 'Cash';
    const id = `TG-${Math.floor(10000 + Math.random() * 89999)}`;

    const booking: Booking = {
      id,
      customerId: String(body.customerId || db.customers[0]?.id || 'CUST-101'),
      customerName: String(body.customerName || 'Guest Customer'),
      customerPhone: String(body.customerPhone || ''),
      bookingCategory: body.bookingCategory || 'City',
      airportDirection: body.airportDirection,
      rentalPackageId: body.rentalPackageId,
      rentalPackageLabel: packageLabel,
      extraKmCharge: db.settings.defaultExtraKmCharge || 14,
      extraHourCharge: db.settings.defaultExtraHourCharge || 220,
      isAdvanceBooking: Boolean(body.isAdvanceBooking),
      from: String(body.from || 'Sivakasi'),
      to: String(body.to || 'Madurai Airport'),
      distanceKm,
      billableKm,
      date: String(body.date || new Date().toISOString().slice(0, 10)),
      pickupTime: String(body.pickupTime || '09:00'),
      endPickupTime: String(body.endPickupTime || '18:00'),
      passengers: Math.max(1, Number(body.passengers) || 1),
      tripType,
      vehicleId: veh?.id || 'TG-V01',
      vehicleName: veh?.name || 'Sedan',
      vehicleNumber: veh?.registrationNumber || '',
      ratePerKm: veh?.pricePerKm || 12,
      subtotalAmount,
      discountAmount,
      couponCode,
      commissionAmount,
      estimatedAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'Online' ? 'Paid' : 'Pending',
      paymentRef:
        paymentMethod === 'Online'
          ? `UPI-${Math.floor(10000000 + Math.random() * 89999999)}`
          : undefined,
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
    db.bookings.unshift(booking);
    addNotif(db, {
      role: 'Admin',
      title: `New ${booking.bookingCategory || 'Ride'} booking ${booking.id}`,
      message: `${booking.customerName} booked ${booking.vehicleName} (${booking.from} → ${booking.to}, ₹${booking.estimatedAmount}).`,
      bookingId: booking.id,
    });
    saveDb(db);
    return {ok: true, status: 201, data: {booking, state: sanitizeState(db)}};
  }

  // Booking sub-routes
  const bookingAction = path.match(/^\/api\/bookings\/([^/]+)\/(.+)$/);
  if (bookingAction) {
    const bookingId = decodeURIComponent(bookingAction[1]);
    const action = bookingAction[2];
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) return {ok: false, status: 404, error: 'Booking not found.'};

    if (action === 'assign' && m === 'POST') {
      const driver = db.drivers.find((d) => d.id === body.driverId);
      if (!driver) return {ok: false, status: 404, error: 'Driver not found.'};
      if (booking.driverId && booking.driverId !== driver.id) {
        const old = db.drivers.find((d) => d.id === booking.driverId);
        if (old && old.availability !== 'On Trip') old.availability = 'Free';
      }
      const waitMode =
        body.requireConfirmation !== undefined
          ? Boolean(body.requireConfirmation)
          : Boolean(db.settings.defaultRequireDriverAccept);
      booking.driverId = driver.id;
      booking.driverName = driver.name;
      booking.driverPhone = driver.phone;
      booking.driverPhotoUrl = driver.photoUrl;
      booking.otp = String(body.otp || booking.otp || randomOtp());
      booking.driverAccepted = !waitMode;
      booking.status = waitMode ? 'Waiting Driver' : 'Confirmed';
      booking.currentLocation = waitMode
        ? `Waiting ${driver.name} confirmation`
        : `Assigned to ${driver.name} · OTP ${booking.otp}`;
      driver.availability = waitMode ? 'Waiting' : 'Waiting';
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh && veh.status === 'Available') {
        veh.status = 'Assigned';
        veh.currentRoute = `${booking.from} → ${booking.to}`;
      }
      addNotif(db, {
        role: 'Customer',
        targetId: booking.customerId,
        title: `Driver assigned for ${booking.id}`,
        message: `${driver.name} assigned. Boarding OTP: ${booking.otp}.`,
        bookingId: booking.id,
      });
      addNotif(db, {
        role: 'Driver',
        targetId: driver.id,
        title: `New trip assigned: ${booking.id}`,
        message: `${booking.from} → ${booking.to} on ${booking.date}.`,
        bookingId: booking.id,
      });
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'driver-response' && m === 'POST') {
      const driver = db.drivers.find((d) => d.id === booking.driverId);
      if (body.action === 'confirm') {
        booking.status = 'Confirmed';
        booking.driverAccepted = true;
        booking.currentLocation = `Confirmed by ${booking.driverName} · Ready for OTP`;
      } else {
        if (driver) driver.availability = 'Free';
        const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
        if (veh && veh.status === 'Assigned') veh.status = 'Available';
        booking.status = 'Pending';
        booking.driverId = null;
        booking.driverName = 'Awaiting reassignment';
        booking.driverPhone = '';
        booking.driverPhotoUrl = undefined;
        booking.driverAccepted = false;
        booking.otp = '';
        booking.reassignNote = String(body.reason || 'Driver requested reassignment');
        booking.currentLocation = 'Returned to dispatch queue';
      }
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'verify-otp' && m === 'POST') {
      const inputOtp = String(body.otp || '').trim();
      if (booking.otp && inputOtp !== booking.otp) {
        return {ok: false, status: 400, error: `Invalid OTP. Expected ${booking.otp} (demo).`};
      }
      booking.status = 'On Trip';
      booking.driverAccepted = true;
      booking.liveProgress = Math.max(12, booking.liveProgress || 12);
      booking.currentLocation = `Departed ${booking.from} · Live GPS active`;
      const driver = db.drivers.find((d) => d.id === booking.driverId);
      if (driver) driver.availability = 'On Trip';
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh) {
        veh.status = 'On Trip';
        veh.liveProgress = booking.liveProgress;
        veh.currentRoute = `${booking.from} → ${booking.to}`;
      }
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'progress' && m === 'POST') {
      const next = Math.min(98, (booking.liveProgress || 12) + 22);
      booking.liveProgress = next;
      booking.currentLocation = `En route ${booking.from} → ${booking.to} · ${next}%`;
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh) {
        veh.liveProgress = next;
        veh.lastLocationText = booking.currentLocation;
      }
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'complete' && m === 'POST') {
      booking.status = 'Completed';
      booking.liveProgress = 100;
      booking.currentLocation = `Completed at ${booking.to}`;
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh) {
        veh.status = 'Available';
        veh.liveProgress = 0;
        veh.currentRoute = `Idle at ${booking.to}`;
      }
      const driver = db.drivers.find((d) => d.id === booking.driverId);
      if (driver) {
        const hasWaiting = db.bookings.some(
          (b) => b.driverId === driver.id && b.id !== booking.id && b.status === 'Waiting Driver',
        );
        driver.availability = hasWaiting ? 'Waiting' : 'Free';
        if (!booking.salaryCredited) {
          const pay = driver.perTripSalary;
          const bonus = driver.completionBonus;
          driver.walletBalance += pay + bonus;
          driver.totalEarned += pay + bonus;
          driver.tripsCompleted += 1;
          driver.totalDistanceKm += booking.billableKm;
          booking.salaryCredited = true;
          db.walletTransactions.unshift(
            {
              id: `WTX-${Date.now()}-1`,
              driverId: driver.id,
              bookingId: booking.id,
              type: 'Trip Salary',
              amount: pay,
              description: `Trip pay · ${booking.from} → ${booking.to} (${booking.id})`,
              timestamp: nowLabel(),
            },
            {
              id: `WTX-${Date.now()}-2`,
              driverId: driver.id,
              bookingId: booking.id,
              type: 'Completion Bonus',
              amount: bonus,
              description: `Safe completion bonus (${booking.id})`,
              timestamp: nowLabel(),
            },
          );
        }
      }
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'cancel' && m === 'POST') {
      if (booking.status === 'Completed') {
        return {ok: false, status: 400, error: 'Completed trips cannot be cancelled.'};
      }
      if (booking.driverId) {
        const drv = db.drivers.find((d) => d.id === booking.driverId);
        if (drv) drv.availability = 'Free';
      }
      const veh = db.vehicles.find((v) => v.id === booking.vehicleId);
      if (veh && (veh.status === 'Assigned' || veh.status === 'On Trip')) {
        veh.status = 'Available';
        veh.liveProgress = 0;
      }
      booking.status = 'Cancelled';
      booking.cancelReason = String(body.reason || 'Cancelled');
      booking.cancelledBy = body.cancelledBy || 'Customer';
      booking.currentLocation = `Cancelled (${booking.cancelledBy})`;
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'rate' && m === 'POST') {
      booking.rating = Math.max(1, Math.min(5, Number(body.rating) || 5));
      booking.reviewComment = String(body.comment || '');
      booking.ratedAt = new Date().toISOString();
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'payment' && m === 'PATCH') {
      if (body.paymentStatus) booking.paymentStatus = body.paymentStatus;
      if (body.paymentMethod) booking.paymentMethod = body.paymentMethod;
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }

    if (action === 'sharing' && (m === 'POST' || m === 'PATCH')) {
      booking.familySharingEnabled = Boolean(body.enabled);
      saveDb(db);
      return {ok: true, status: 200, data: {booking, state: sanitizeState(db)}};
    }
  }

  // Customers CRUD
  if (m === 'POST' && path === '/api/customers') {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    if (!name || !phone) {
      return {ok: false, status: 400, error: 'Customer name and phone are required.'};
    }
    const newCust: StoredCustomer = {
      id: `CUST-${101 + db.customers.length + Math.floor(Math.random() * 50)}`,
      name,
      phone,
      email: String(body.email || `${phone.replace(/\D/g, '')}@ffitcab.demo`),
      password: String(body.password || 'demo123'),
      photoUrl: body.photoUrl ? String(body.photoUrl) : undefined,
      defaultPickup: String(body.defaultPickup || 'Sivakasi'),
      emergencyContactName: body.emergencyContactName
        ? String(body.emergencyContactName)
        : undefined,
      emergencyContactPhone: body.emergencyContactPhone
        ? String(body.emergencyContactPhone)
        : undefined,
      autoShareLocation:
        typeof body.autoShareLocation === 'boolean' ? body.autoShareLocation : true,
      createdAt: new Date().toISOString(),
    };
    db.customers.unshift(newCust);
    saveDb(db);
    return {
      ok: true,
      status: 201,
      data: {customer: sanitizeCustomer(newCust), state: sanitizeState(db)},
    };
  }

  const custMatch = path.match(/^\/api\/customers\/([^/]+)$/);
  if (custMatch && m === 'PATCH') {
    const id = decodeURIComponent(custMatch[1]);
    const cust = db.customers.find((c) => c.id === id);
    if (!cust) return {ok: false, status: 404, error: 'Customer not found.'};
    if (body.name !== undefined && !String(body.name).trim()) {
      return {ok: false, status: 400, error: 'Name cannot be empty.'};
    }
    if (body.phone !== undefined && !String(body.phone).trim()) {
      return {ok: false, status: 400, error: 'Phone cannot be empty.'};
    }
    if (body.name !== undefined) cust.name = String(body.name).trim();
    if (body.phone !== undefined) cust.phone = String(body.phone).trim();
    if (body.email !== undefined) cust.email = String(body.email).trim();
    if (body.defaultPickup !== undefined) cust.defaultPickup = String(body.defaultPickup).trim();
    if (body.emergencyContactName !== undefined) {
      cust.emergencyContactName = String(body.emergencyContactName).trim() || undefined;
    }
    if (body.emergencyContactPhone !== undefined) {
      cust.emergencyContactPhone = String(body.emergencyContactPhone).trim() || undefined;
    }
    if (body.photoUrl !== undefined) {
      cust.photoUrl = body.photoUrl ? String(body.photoUrl) : undefined;
    }
    if (typeof body.autoShareLocation === 'boolean') {
      cust.autoShareLocation = body.autoShareLocation;
    }
    if (body.password && String(body.password).trim()) {
      cust.password = String(body.password);
    }
    // Sync active bookings
    db.bookings.forEach((b) => {
      if (b.customerId === cust.id && b.status !== 'Completed' && b.status !== 'Cancelled') {
        b.customerName = cust.name;
        b.customerPhone = cust.phone;
      }
    });
    saveDb(db);
    const safe = sanitizeCustomer(cust);
    return {ok: true, status: 200, data: {user: safe, customer: safe, state: sanitizeState(db)}};
  }

  // Drivers CRUD & withdraw
  const drvWithdraw = path.match(/^\/api\/drivers\/([^/]+)\/withdraw$/);
  if (drvWithdraw && m === 'POST') {
    const id = decodeURIComponent(drvWithdraw[1]);
    const drv = db.drivers.find((d) => d.id === id);
    if (!drv) return {ok: false, status: 404, error: 'Driver not found.'};
    const amount = Number(body.amount || 0);
    if (amount <= 0 || amount > drv.walletBalance) {
      return {ok: false, status: 400, error: 'Insufficient wallet balance.'};
    }
    drv.walletBalance -= amount;
    drv.totalWithdrawn += amount;
    db.walletTransactions.unshift({
      id: `WTX-${Date.now()}`,
      driverId: drv.id,
      type: 'Withdrawal',
      amount: -amount,
      description: `Transferred to ${drv.bankName} ****${drv.bankAccountNumber.slice(-4)}`,
      bankRef: `IMPS-${Math.floor(10000000 + Math.random() * 89999999)}`,
      timestamp: nowLabel(),
    });
    saveDb(db);
    return {ok: true, status: 200, data: {driver: sanitizeDriver(drv), state: sanitizeState(db)}};
  }

  if (m === 'POST' && path === '/api/drivers') {
    const name = String(body.name || '').trim();
    const username = String(body.username || '').trim().toLowerCase();
    if (!name || !username) {
      return {ok: false, status: 400, error: 'Driver name and username are required.'};
    }
    if (db.drivers.some((d) => d.username.toLowerCase() === username)) {
      return {ok: false, status: 409, error: 'Username already exists.'};
    }
    const newDrv: StoredDriver = {
      id: String(body.id || `DRV-${101 + db.drivers.length + Math.floor(Math.random() * 50)}`),
      name,
      phone: String(body.phone || ''),
      username,
      password: String(body.password || '1234'),
      photoUrl: body.photoUrl ? String(body.photoUrl) : undefined,
      licenseNumber: String(body.licenseNumber || '').toUpperCase(),
      aadhaarNumber: String(body.aadhaarNumber || ''),
      panNumber: body.panNumber ? String(body.panNumber).toUpperCase() : undefined,
      bankAccountNumber: String(body.bankAccountNumber || ''),
      bankIfsc: String(body.bankIfsc || 'SBIN0001001').toUpperCase(),
      bankName: String(body.bankName || 'State Bank of India'),
      assignedVehicleId: String(body.assignedVehicleId || db.vehicles[0]?.id || 'TG-V01'),
      perTripSalary: Number(body.perTripSalary || 800),
      completionBonus: Number(body.completionBonus || 250),
      availability: 'Free',
      walletBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      tripsCompleted: 0,
      totalDistanceKm: 0,
      joinedDate: nowLabel().split(',')[0],
    };
    db.drivers.push(newDrv);
    saveDb(db);
    return {
      ok: true,
      status: 201,
      data: {driver: sanitizeDriver(newDrv), state: sanitizeState(db)},
    };
  }

  const drvMatch = path.match(/^\/api\/drivers\/([^/]+)$/);
  if (drvMatch && m === 'PATCH') {
    const id = decodeURIComponent(drvMatch[1]);
    const drv = db.drivers.find((d) => d.id === id);
    if (!drv) return {ok: false, status: 404, error: 'Driver not found.'};
    if (body.username !== undefined) {
      const nextU = String(body.username).trim().toLowerCase();
      if (!nextU) return {ok: false, status: 400, error: 'Username cannot be empty.'};
      if (db.drivers.some((d) => d.id !== drv.id && d.username.toLowerCase() === nextU)) {
        return {ok: false, status: 409, error: 'Username already used by another driver.'};
      }
      drv.username = nextU;
    }
    if (body.name !== undefined && String(body.name).trim()) drv.name = String(body.name).trim();
    if (body.phone !== undefined && String(body.phone).trim()) drv.phone = String(body.phone).trim();
    if (body.licenseNumber !== undefined) drv.licenseNumber = String(body.licenseNumber).toUpperCase();
    if (body.aadhaarNumber !== undefined) drv.aadhaarNumber = String(body.aadhaarNumber);
    if (body.panNumber !== undefined) {
      drv.panNumber = String(body.panNumber).trim().toUpperCase() || undefined;
    }
    if (body.bankName !== undefined) drv.bankName = String(body.bankName);
    if (body.bankAccountNumber !== undefined) drv.bankAccountNumber = String(body.bankAccountNumber);
    if (body.bankIfsc !== undefined) drv.bankIfsc = String(body.bankIfsc).toUpperCase();
    if (body.assignedVehicleId !== undefined) drv.assignedVehicleId = String(body.assignedVehicleId);
    if (body.perTripSalary !== undefined) drv.perTripSalary = Number(body.perTripSalary);
    if (body.completionBonus !== undefined) drv.completionBonus = Number(body.completionBonus);
    if (body.availability !== undefined) drv.availability = body.availability;
    if (body.photoUrl !== undefined) {
      drv.photoUrl = body.photoUrl ? String(body.photoUrl) : undefined;
    }
    if (body.password && String(body.password).trim()) {
      drv.password = String(body.password);
    }
    // Sync active bookings
    db.bookings.forEach((b) => {
      if (b.driverId === drv.id && b.status !== 'Completed' && b.status !== 'Cancelled') {
        b.driverName = drv.name;
        b.driverPhone = drv.phone;
        b.driverPhotoUrl = drv.photoUrl;
      }
    });
    saveDb(db);
    const safe = sanitizeDriver(drv);
    return {ok: true, status: 200, data: {user: safe, driver: safe, state: sanitizeState(db)}};
  }

  // Vehicles CRUD
  if (m === 'POST' && path === '/api/vehicles') {
    const vid = String(body.id || `TG-V0${db.vehicles.length + 1}`).toUpperCase();
    if (db.vehicles.some((v) => v.id === vid)) {
      return {ok: false, status: 409, error: `Vehicle ID ${vid} already exists.`};
    }
    const veh: Vehicle = {
      id: vid,
      registrationNumber: String(body.registrationNumber || '').toUpperCase(),
      name: String(body.name || 'New Vehicle'),
      type: body.type || 'SUV / MUV',
      year: Number(body.year) || 2025,
      seats: Math.max(2, Number(body.seats) || 4),
      pricePerKm: Math.max(8, Number(body.pricePerKm) || 15),
      baseFare: Math.max(100, Number(body.baseFare) || 400),
      fuelType: body.fuelType || 'Diesel',
      ac: body.ac !== undefined ? Boolean(body.ac) : true,
      luggageCapacity: String(body.luggageCapacity || '4 bags'),
      features: ['AC', 'GPS Tracking', 'First-Aid Kit'],
      description: String(body.description || 'Added to fleet.'),
      imageUrl: normalizeAssetUrl(String(body.imageUrl || fleetSuvImg)),
      status: 'Available',
      currentRoute: 'Idle at Central Depot',
      lastLocationText: 'Central Depot',
      liveProgress: 0,
    };
    db.vehicles.push(veh);
    saveDb(db);
    return {ok: true, status: 201, data: {vehicle: veh, state: sanitizeState(db)}};
  }

  const vehMatch = path.match(/^\/api\/vehicles\/([^/]+)$/);
  if (vehMatch && m === 'PATCH') {
    const id = decodeURIComponent(vehMatch[1]);
    const veh = db.vehicles.find((v) => v.id === id);
    if (!veh) return {ok: false, status: 404, error: 'Vehicle not found.'};
    if (body.name !== undefined && !String(body.name).trim()) {
      return {ok: false, status: 400, error: 'Vehicle name cannot be empty.'};
    }
    if (body.registrationNumber !== undefined && !String(body.registrationNumber).trim()) {
      return {ok: false, status: 400, error: 'Registration number cannot be empty.'};
    }
    if (body.name !== undefined) veh.name = String(body.name).trim();
    if (body.registrationNumber !== undefined) {
      veh.registrationNumber = String(body.registrationNumber).trim().toUpperCase();
    }
    if (body.type !== undefined) veh.type = body.type;
    if (body.year !== undefined) veh.year = Number(body.year) || veh.year;
    if (body.seats !== undefined) veh.seats = Math.max(2, Number(body.seats) || veh.seats);
    if (body.pricePerKm !== undefined) veh.pricePerKm = Math.max(8, Number(body.pricePerKm));
    if (body.baseFare !== undefined) veh.baseFare = Math.max(100, Number(body.baseFare));
    if (body.fuelType !== undefined) veh.fuelType = body.fuelType;
    if (typeof body.ac === 'boolean') veh.ac = body.ac;
    if (body.luggageCapacity !== undefined) veh.luggageCapacity = String(body.luggageCapacity);
    if (body.description !== undefined) veh.description = String(body.description);
    if (body.imageUrl !== undefined) veh.imageUrl = String(body.imageUrl);
    if (body.status !== undefined) veh.status = body.status;

    db.bookings.forEach((b) => {
      if (b.vehicleId === veh.id && b.status !== 'Completed' && b.status !== 'Cancelled') {
        b.vehicleName = veh.name;
        b.vehicleNumber = veh.registrationNumber;
      }
    });
    saveDb(db);
    return {ok: true, status: 200, data: {vehicle: veh, state: sanitizeState(db)}};
  }

  // Rental packages
  if (m === 'POST' && path === '/api/rental-packages') {
    const pkg: RentalPackage = {
      id: `PKG-${Date.now()}`,
      label: String(body.label || 'Custom Package'),
      hours: Number(body.hours || 4),
      kmLimit: Number(body.kmLimit || 40),
      basePriceSedan: Number(body.basePriceSedan || 1100),
      basePriceSuv: Number(body.basePriceSuv || 1600),
      basePriceVan: Number(body.basePriceVan || 2400),
      extraKmCharge: Number(body.extraKmCharge || 14),
      extraHourCharge: Number(body.extraHourCharge || 220),
      active: true,
    };
    db.rentalPackages.push(pkg);
    saveDb(db);
    return {ok: true, status: 201, data: {package: pkg, state: sanitizeState(db)}};
  }

  const pkgMatch = path.match(/^\/api\/rental-packages\/([^/]+)$/);
  if (pkgMatch && m === 'DELETE') {
    const id = decodeURIComponent(pkgMatch[1]);
    db.rentalPackages = db.rentalPackages.filter((p) => p.id !== id);
    saveDb(db);
    return {ok: true, status: 200, data: {state: sanitizeState(db)}};
  }

  // Coupons
  if (m === 'POST' && path === '/api/coupons') {
    const cpn: CouponOffer = {
      id: `CPN-${Date.now()}`,
      code: String(body.code || 'OFFER').toUpperCase(),
      title: String(body.title || 'Special Offer'),
      description: String(body.description || 'Discount offer'),
      discountType: body.discountType === 'Percent' ? 'Percent' : 'Flat',
      discountValue: Number(body.discountValue || 100),
      minFare: Number(body.minFare || 500),
      maxDiscount: Number(body.maxDiscount || 250),
      active: true,
      usageCount: 0,
    };
    db.coupons.unshift(cpn);
    saveDb(db);
    return {ok: true, status: 201, data: {coupon: cpn, state: sanitizeState(db)}};
  }

  const cpnMatch = path.match(/^\/api\/coupons\/([^/]+)$/);
  if (cpnMatch) {
    const id = decodeURIComponent(cpnMatch[1]);
    if (m === 'PATCH') {
      const c = db.coupons.find((x) => x.id === id);
      if (c && typeof body.active === 'boolean') c.active = body.active;
      saveDb(db);
      return {ok: true, status: 200, data: {state: sanitizeState(db)}};
    }
    if (m === 'DELETE') {
      db.coupons = db.coupons.filter((x) => x.id !== id);
      saveDb(db);
      return {ok: true, status: 200, data: {state: sanitizeState(db)}};
    }
  }

  // Owner vehicle requests
  if (m === 'POST' && path === '/api/owner-requests') {
    const req: OwnerVehicleRequest = {
      id: `OVR-${302 + db.ownerVehicleRequests.length}`,
      customerId: String(body.customerId || db.customers[0]?.id || 'CUST-101'),
      ownerName: String(body.ownerName || ''),
      ownerPhone: String(body.ownerPhone || ''),
      ownerEmail: String(body.ownerEmail || ''),
      vehicleName: String(body.vehicleName || ''),
      registrationNumber: String(body.registrationNumber || '').toUpperCase(),
      vehicleType: body.vehicleType || 'Sedan',
      year: Number(body.year) || 2024,
      seats: Number(body.seats) || 4,
      fuelType: body.fuelType || 'Diesel',
      photoUrl: body.photoUrl ? normalizeAssetUrl(String(body.photoUrl)) : fleetSedanImg,
      city: String(body.city || 'Sivakasi'),
      expectedMonthlyRent: Number(body.expectedMonthlyRent || 25000),
      queryMessage: String(body.queryMessage || ''),
      documents: body.documents || {
        rcBook: true,
        insurance: true,
        permit: true,
        fitnessCert: false,
        puc: true,
      },
      status: 'Pending Review',
      totalPaidToOwner: 0,
      createdAt: new Date().toISOString(),
    };
    db.ownerVehicleRequests.unshift(req);
    addNotif(db, {
      role: 'Admin',
      title: `New owner vehicle request ${req.id}`,
      message: `${req.ownerName} submitted ${req.vehicleName} (${req.registrationNumber}).`,
    });
    saveDb(db);
    return {ok: true, status: 201, data: {request: req, state: sanitizeState(db)}};
  }

  const ovrRespond = path.match(/^\/api\/owner-requests\/([^/]+)\/respond$/);
  if (ovrRespond && m === 'POST') {
    const id = decodeURIComponent(ovrRespond[1]);
    const req = db.ownerVehicleRequests.find((r) => r.id === id);
    if (!req) return {ok: false, status: 404, error: 'Request not found.'};
    const nextStatus =
      body.status ||
      (body.decision === 'Accept'
        ? 'Accepted'
        : body.decision === 'Reject'
          ? 'Rejected'
          : req.status);

    req.status = nextStatus;
    if (body.adminMessage !== undefined) req.adminMessage = String(body.adminMessage);
    if (body.conditionNotes !== undefined) req.conditionNotes = String(body.conditionNotes);
    if (body.documentsVerified !== undefined) req.documentsVerified = Boolean(body.documentsVerified);
    if (body.inspectionDate !== undefined) req.inspectionDate = String(body.inspectionDate);
    if (body.officeAddress !== undefined) req.officeAddress = String(body.officeAddress);

    if (nextStatus === 'Accepted') {
      req.agreedMonthlyRent = Number(body.agreedMonthlyRent || req.expectedMonthlyRent);
      req.acceptedAt = new Date().toISOString();
      if (!req.attachedVehicleId) {
        const vid = `TG-V0${db.vehicles.length + 1}`;
        req.attachedVehicleId = vid;
        db.vehicles.push({
          id: vid,
          registrationNumber: req.registrationNumber,
          name: req.vehicleName,
          type: req.vehicleType,
          year: req.year,
          seats: req.seats,
          pricePerKm: req.vehicleType.includes('Van') ? 26 : req.vehicleType.includes('SUV') ? 18 : 13,
          baseFare: req.vehicleType.includes('Van') ? 750 : 400,
          fuelType: req.fuelType,
          ac: true,
          luggageCapacity: '4 bags',
          features: ['AC', 'GPS Tracker'],
          description: `Partner fleet vehicle owned by ${req.ownerName}.`,
          imageUrl: normalizeAssetUrl(req.photoUrl || fleetSedanImg),
          status: 'Available',
          currentRoute: `Idle at ${req.city}`,
          lastLocationText: req.city,
          liveProgress: 0,
        });
      }
    }
    saveDb(db);
    return {ok: true, status: 200, data: {request: req, state: sanitizeState(db)}};
  }

  const ovrPayout = path.match(/^\/api\/owner-requests\/([^/]+)\/payout$/);
  if (ovrPayout && m === 'POST') {
    const id = decodeURIComponent(ovrPayout[1]);
    const req = db.ownerVehicleRequests.find((r) => r.id === id);
    if (!req) return {ok: false, status: 404, error: 'Request not found.'};
    const amount = Number(body.amount || 0);
    if (amount <= 0) return {ok: false, status: 400, error: 'Invalid payout amount.'};
    const payout: OwnerPayoutRecord = {
      id: `OPAY-${Date.now()}`,
      requestId: req.id,
      vehicleId: req.attachedVehicleId || 'TG-V01',
      ownerName: req.ownerName,
      monthLabel: String(body.monthLabel || 'Dec 2026'),
      amount,
      paymentMode: body.paymentMode || 'Bank Transfer',
      reference: String(body.reference || `REF-${Math.floor(100000 + Math.random() * 899999)}`),
      note: String(body.note || 'Monthly lease payout'),
      paidAt: nowLabel(),
    };
    db.ownerPayouts.unshift(payout);
    req.totalPaidToOwner = (req.totalPaidToOwner || 0) + amount;
    saveDb(db);
    return {ok: true, status: 201, data: {payout, state: sanitizeState(db)}};
  }

  // SOS Alerts
  if (m === 'POST' && path === '/api/sos') {
    const alert: SosAlert = {
      id: `SOS-${Date.now()}`,
      bookingId: body.bookingId ? String(body.bookingId) : undefined,
      customerId: String(body.customerId || ''),
      customerName: String(body.customerName || 'Customer'),
      customerPhone: String(body.customerPhone || ''),
      location: String(body.location || 'Unknown location'),
      message: String(body.message || 'Emergency help requested!'),
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    db.sosAlerts.unshift(alert);
    addNotif(db, {
      role: 'Admin',
      title: `🚨 SOS Alert from ${alert.customerName}`,
      message: `${alert.location} — ${alert.message}`,
      bookingId: alert.bookingId,
    });
    saveDb(db);
    return {ok: true, status: 201, data: {alert, state: sanitizeState(db)}};
  }

  const sosResolve = path.match(/^\/api\/sos\/([^/]+)\/resolve$/);
  if (sosResolve && m === 'POST') {
    const id = decodeURIComponent(sosResolve[1]);
    const alert = db.sosAlerts.find((s) => s.id === id);
    if (alert) {
      alert.status = 'Resolved';
      alert.resolvedAt = new Date().toISOString();
    }
    saveDb(db);
    return {ok: true, status: 200, data: {state: sanitizeState(db)}};
  }

  // Notifications
  if (m === 'POST' && path === '/api/notifications/read') {
    const role = body.role;
    db.notifications = db.notifications.map((n) =>
      !role || n.role === role ? {...n, read: true} : n,
    );
    saveDb(db);
    return {ok: true, status: 200, data: {state: sanitizeState(db)}};
  }

  if (m === 'POST' && path === '/api/notifications/broadcast') {
    addNotif(db, {
      role: body.role || 'Customer',
      title: String(body.title || 'Announcement'),
      message: String(body.message || ''),
    });
    saveDb(db);
    return {ok: true, status: 201, data: {state: sanitizeState(db)}};
  }

  // Settings
  if ((m === 'PATCH' || m === 'POST') && path === '/api/settings') {
    db.settings = {
      ...db.settings,
      companyName: body.companyName ? String(body.companyName) : db.settings.companyName,
      supportPhone: body.supportPhone ? String(body.supportPhone) : db.settings.supportPhone,
      supportEmail: body.supportEmail ? String(body.supportEmail) : db.settings.supportEmail,
      supportWebsite:
        body.supportWebsite !== undefined
          ? String(body.supportWebsite)
          : db.settings.supportWebsite,
      officeAddress: body.officeAddress ? String(body.officeAddress) : db.settings.officeAddress,
      twoWayDriverAllowance:
        body.twoWayDriverAllowance != null
          ? Number(body.twoWayDriverAllowance)
          : db.settings.twoWayDriverAllowance,
      defaultExtraKmCharge:
        body.defaultExtraKmCharge != null
          ? Number(body.defaultExtraKmCharge)
          : db.settings.defaultExtraKmCharge,
      defaultExtraHourCharge:
        body.defaultExtraHourCharge != null
          ? Number(body.defaultExtraHourCharge)
          : db.settings.defaultExtraHourCharge,
      platformCommissionPercent:
        body.platformCommissionPercent != null
          ? Number(body.platformCommissionPercent)
          : db.settings.platformCommissionPercent,
      defaultRequireDriverAccept:
        typeof body.defaultRequireDriverAccept === 'boolean'
          ? body.defaultRequireDriverAccept
          : db.settings.defaultRequireDriverAccept,
      liveSimulationEnabled:
        typeof body.liveSimulationEnabled === 'boolean'
          ? body.liveSimulationEnabled
          : db.settings.liveSimulationEnabled,
      themeId: body.themeId ? String(body.themeId) : db.settings.themeId,
      customAccentColor: body.customAccentColor
        ? String(body.customAccentColor)
        : db.settings.customAccentColor,
    };
    saveDb(db);
    return {ok: true, status: 200, data: {state: sanitizeState(db)}};
  }

  return {ok: false, status: 404, error: `Unknown local route: ${m} ${path}`};
}
