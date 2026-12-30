export interface CityPoint {
  name: string;
  lat: number;
  lng: number;
  x: number; // SVG map 0..100
  y: number; // SVG map 0..100
}

// Bounding box across South India (lat 8.0..13.5, lng 76.2..80.4) -> SVG 10..90
function toSvg(lat: number, lng: number): {x: number; y: number} {
  const x = Math.max(8, Math.min(92, Math.round(((lng - 76.2) / (80.4 - 76.2)) * 80 + 10)));
  const y = Math.max(8, Math.min(94, Math.round((1 - (lat - 8.0) / (13.4 - 8.0)) * 84 + 8)));
  return {x, y};
}

const RAW_CITIES: Array<{name: string; lat: number; lng: number}> = [
  {name: 'Sivakasi', lat: 9.4533, lng: 77.8024},
  {name: 'Madurai', lat: 9.9252, lng: 78.1198},
  {name: 'Madurai Airport', lat: 9.8345, lng: 78.0934},
  {name: 'Virudhunagar', lat: 9.5872, lng: 77.9514},
  {name: 'Kodaikanal', lat: 10.2381, lng: 77.4892},
  {name: 'Trichy', lat: 10.7905, lng: 78.7047},
  {name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047},
  {name: 'Chennai', lat: 13.0827, lng: 80.2707},
  {name: 'Chennai Airport', lat: 12.9941, lng: 80.1709},
  {name: 'Coimbatore', lat: 11.0168, lng: 76.9558},
  {name: 'Coimbatore Airport', lat: 11.0300, lng: 77.0434},
  {name: 'Tirunelveli', lat: 8.7139, lng: 77.7567},
  {name: 'Rameshwaram', lat: 9.2876, lng: 79.3129},
  {name: 'Kanyakumari', lat: 8.0883, lng: 77.5385},
  {name: 'Tuticorin', lat: 8.7642, lng: 78.1348},
  {name: 'Thoothukudi', lat: 8.7642, lng: 78.1348},
  {name: 'Tenkasi', lat: 8.9598, lng: 77.3161},
  {name: 'Courtallam', lat: 8.9341, lng: 77.2775},
  {name: 'Salem', lat: 11.6643, lng: 78.1460},
  {name: 'Ooty', lat: 11.4102, lng: 76.6950},
  {name: 'Bengaluru', lat: 12.9716, lng: 77.5946},
  {name: 'Bangalore', lat: 12.9716, lng: 77.5946},
  {name: 'Kochi', lat: 9.9312, lng: 76.2673},
  {name: 'Munnar', lat: 10.0889, lng: 77.0595},
  {name: 'Rajapalayam', lat: 9.4525, lng: 77.5533},
  {name: 'Srivilliputhur', lat: 9.5121, lng: 77.6339},
  {name: 'Sattur', lat: 9.3547, lng: 77.9173},
  {name: 'Kovilpatti', lat: 9.1714, lng: 77.8705},
  {name: 'Aruppukottai', lat: 9.5085, lng: 78.0960},
  {name: 'Karaikudi', lat: 10.0735, lng: 78.7732},
  {name: 'Dindigul', lat: 10.3624, lng: 77.9695},
  {name: 'Palani', lat: 10.4500, lng: 77.5200},
  {name: 'Theni', lat: 10.0104, lng: 77.4768},
  {name: 'Pollachi', lat: 10.6609, lng: 77.0048},
  {name: 'Erode', lat: 11.3410, lng: 77.7172},
  {name: 'Tiruppur', lat: 11.1085, lng: 77.3411},
  {name: 'Karur', lat: 10.9601, lng: 78.0766},
  {name: 'Namakkal', lat: 11.2189, lng: 78.1674},
  {name: 'Thanjavur', lat: 10.7870, lng: 79.1378},
  {name: 'Kumbakonam', lat: 10.9617, lng: 79.3881},
  {name: 'Velankanni', lat: 10.6819, lng: 79.8437},
  {name: 'Nagapattinam', lat: 10.7672, lng: 79.8449},
  {name: 'Pondicherry', lat: 11.9416, lng: 79.8083},
  {name: 'Puducherry', lat: 11.9416, lng: 79.8083},
  {name: 'Vellore', lat: 12.9165, lng: 79.1325},
  {name: 'Kanchipuram', lat: 12.8342, lng: 79.7036},
  {name: 'Mahabalipuram', lat: 12.6208, lng: 80.1945},
  {name: 'Hosur', lat: 12.7409, lng: 77.8253},
  {name: 'Nagercoil', lat: 8.1833, lng: 77.4119},
  {name: 'Marthandam', lat: 8.3084, lng: 77.2244},
  {name: 'Tiruchendur', lat: 8.4966, lng: 78.1268},
  {name: 'Pudukottai', lat: 10.3797, lng: 78.8208},
  {name: 'Villupuram', lat: 11.9401, lng: 79.4861},
  {name: 'Tiruvannamalai', lat: 12.2253, lng: 79.0747},
  {name: 'Cuddalore', lat: 11.7480, lng: 79.7714},
  {name: 'Yercaud', lat: 11.7748, lng: 78.2097},
  {name: 'Valparai', lat: 10.3270, lng: 76.9554},
  {name: 'Thekkady', lat: 9.6031, lng: 77.1615},
  {name: 'Trivandrum', lat: 8.5241, lng: 76.9366},
  {name: 'Tirupati', lat: 13.6288, lng: 79.4192},
  {name: 'Mysuru', lat: 12.2958, lng: 76.6394},
  {name: 'Mysore', lat: 12.2958, lng: 76.6394},
  {name: 'Hyderabad', lat: 17.3850, lng: 78.4867},
];

export const KNOWN_LOCATIONS: CityPoint[] = RAW_CITIES.map((c) => {
  const {x, y} = toSvg(c.lat, c.lng);
  return {...c, x, y};
});

export function findKnownLocation(name: string): CityPoint | null {
  const clean = name.trim().toLowerCase();
  if (clean.length < 2) return null;

  // 1. Exact match
  const exact = KNOWN_LOCATIONS.find((loc) => loc.name.toLowerCase() === clean);
  if (exact) return exact;

  // 2. Starts-with match (only for >= 3 chars)
  if (clean.length >= 3) {
    const prefix = KNOWN_LOCATIONS.find((loc) =>
      loc.name.toLowerCase().startsWith(clean),
    );
    if (prefix) return prefix;

    // 3. Input contains full known city name (e.g. "Sivakasi Bus Stand")
    const contained = KNOWN_LOCATIONS.find((loc) =>
      clean.includes(loc.name.toLowerCase()),
    );
    if (contained) return contained;
  }

  return null;
}

export function haversineRoadKm(
  a: {lat: number; lng: number},
  b: {lat: number; lng: number},
): number {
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
  // Highway winding factor: shorter trips wind more (~1.26), long highway trips ~1.17
  const factor = straightKm > 250 ? 1.17 : straightKm > 80 ? 1.22 : 1.26;
  return Math.max(8, Math.round(straightKm * factor));
}

export function calculateRouteEstimate(
  from: string,
  to: string,
  overrideCoords?: {
    fromLat?: number;
    fromLng?: number;
    toLat?: number;
    toLng?: number;
  },
): {
  distanceKm: number;
  fromPoint: CityPoint;
  toPoint: CityPoint;
  etaMinutes: number;
  matchedFrom: boolean;
  matchedTo: boolean;
} {
  const knownFrom = findKnownLocation(from);
  const knownTo = findKnownLocation(to);

  const fromPoint: CityPoint =
    overrideCoords?.fromLat != null && overrideCoords?.fromLng != null
      ? {
          name: from.trim() || 'Pickup',
          lat: overrideCoords.fromLat,
          lng: overrideCoords.fromLng,
          ...toSvg(overrideCoords.fromLat, overrideCoords.fromLng),
        }
      : knownFrom || {name: from.trim() || 'Pickup', lat: 9.4533, lng: 77.8024, x: 32, y: 68};

  const toPoint: CityPoint =
    overrideCoords?.toLat != null && overrideCoords?.toLng != null
      ? {
          name: to.trim() || 'Drop',
          lat: overrideCoords.toLat,
          lng: overrideCoords.toLng,
          ...toSvg(overrideCoords.toLat, overrideCoords.toLng),
        }
      : knownTo || {name: to.trim() || 'Drop', lat: 9.9252, lng: 78.1198, x: 52, y: 50};

  if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
    return {
      distanceKm: 12,
      fromPoint,
      toPoint,
      etaMinutes: 25,
      matchedFrom: Boolean(knownFrom),
      matchedTo: Boolean(knownTo),
    };
  }

  const distanceKm = haversineRoadKm(fromPoint, toPoint);
  const avgSpeedKmh = distanceKm > 200 ? 58 : 48;
  const etaMinutes = Math.max(20, Math.round((distanceKm / avgSpeedKmh) * 60));

  return {
    distanceKm,
    fromPoint,
    toPoint,
    etaMinutes,
    matchedFrom: Boolean(knownFrom || overrideCoords?.fromLat != null),
    matchedTo: Boolean(knownTo || overrideCoords?.toLat != null),
  };
}

export function formatMoney(n: number): string {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function calculateTripFare(params: {
  distanceKm: number;
  tripType: 'One way' | 'Two way';
  pricePerKm: number;
  baseFare: number;
  twoWayAllowance?: number;
}): {
  billableKm: number;
  distanceCharge: number;
  driverAllowance: number;
  totalFare: number;
} {
  const billableKm =
    params.tripType === 'Two way' ? params.distanceKm * 2 : params.distanceKm;
  const distanceCharge = billableKm * params.pricePerKm;
  const driverAllowance =
    params.tripType === 'Two way' ? (params.twoWayAllowance ?? 350) : 0;
  const totalFare = params.baseFare + distanceCharge + driverAllowance;
  return {billableKm, distanceCharge, driverAllowance, totalFare};
}

export async function compressImageFile(
  file: File,
  maxWidth = 640,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
