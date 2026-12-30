export type Role = 'Customer' | 'Driver' | 'Admin';

export type TripStatus =
  | 'Pending'
  | 'Waiting Driver'
  | 'Confirmed'
  | 'On Trip'
  | 'Completed'
  | 'Cancelled';

export type BookingCategory = 'City Ride' | 'Rental Package' | 'Outstation' | 'Airport';

export type PaymentMethod = 'Cash' | 'Online';
export type PaymentStatus = 'Pending' | 'Paid';

export type DriverAvailability = 'Free' | 'Waiting' | 'On Trip' | 'Offline';

export type VehicleStatus = 'Available' | 'Assigned' | 'On Trip' | 'Maintenance';

export interface CustomerUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  photoUrl?: string;
  defaultPickup?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  autoShareLocation?: boolean;
  createdAt: string;
  syncPending?: boolean;
}

export interface Vehicle {
  id: string; // e.g., TG-V01
  registrationNumber: string; // e.g., TN 67 AB 1234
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
  status: VehicleStatus;
  currentRoute: string;
  lastLocationText: string;
  liveProgress: number;
  ownershipType?: 'Company' | 'Owner Attached';
  ownerName?: string;
  ownerPhone?: string;
  monthlyRent?: number;
  rentalRequestId?: string;
  syncPending?: boolean;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  username: string;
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
  availability: DriverAvailability;
  walletBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  tripsCompleted: number;
  totalDistanceKm: number;
  ratingAvg?: number;
  ratingCount?: number;
  joinedDate: string;
  syncPending?: boolean;
}

export interface RentalPackage {
  id: string;
  label: string; // e.g., '2 Hours – 20 KM'
  hours: number;
  kmLimit: number;
  basePriceSedan: number;
  basePriceSuv: number;
  basePriceVan: number;
  extraKmCharge: number;
  extraHourCharge: number;
  active: boolean;
}

export interface CouponOffer {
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

export type OwnerRequestStatus =
  | 'Pending Review'
  | 'Bring to Office'
  | 'Inspector Coming'
  | 'Accepted'
  | 'Rejected';

export interface OwnerVehicleRequest {
  id: string;
  customerId: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  vehicleName: string;
  registrationNumber: string;
  vehicleType: Vehicle['type'];
  year: number;
  seats: number;
  fuelType: Vehicle['fuelType'];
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
  status: OwnerRequestStatus;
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

export interface OwnerPayoutRecord {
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

export interface SosAlert {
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

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  bookingCategory?: BookingCategory;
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
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentRef?: string;
  specialPersons: string[];
  specialRequirements: string;
  status: TripStatus;
  driverId: string | null;
  driverName: string;
  driverPhone: string;
  driverPhotoUrl?: string;
  otp: string;
  driverAccepted: boolean;
  reassignNote?: string;
  cancelReason?: string;
  cancelledBy?: Role;
  cancelledAt?: string;
  rating?: number;
  reviewComment?: string;
  ratedAt?: string;
  liveProgress: number;
  currentLocation: string;
  familySharingEnabled: boolean;
  salaryCredited: boolean;
  createdAt: string;
  syncPending?: boolean;
}

export interface WalletTransaction {
  id: string;
  driverId: string;
  bookingId?: string;
  type: 'Trip Salary' | 'Completion Bonus' | 'Withdrawal';
  amount: number;
  description: string;
  bankRef?: string;
  timestamp: string;
  syncPending?: boolean;
}

export interface AppNotification {
  id: string;
  role: Role;
  targetId?: string;
  title: string;
  message: string;
  bookingId?: string;
  read: boolean;
  createdAt: string;
}

export interface CompanySettings {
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
  themeId?: string;
  customAccentColor?: string;
}

export interface AppStatePayload {
  customers: CustomerUser[];
  vehicles: Vehicle[];
  drivers: Driver[];
  bookings: Booking[];
  walletTransactions: WalletTransaction[];
  notifications: AppNotification[];
  rentalPackages?: RentalPackage[];
  coupons?: CouponOffer[];
  ownerVehicleRequests?: OwnerVehicleRequest[];
  ownerPayouts?: OwnerPayoutRecord[];
  sosAlerts?: SosAlert[];
  settings: CompanySettings;
}
