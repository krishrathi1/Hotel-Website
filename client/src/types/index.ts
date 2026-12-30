export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: "USER" | "ADMIN";
  emailVerified: boolean;
  avatarUrl?: string | null;
  createdAt?: string;
}

export interface HotelImage {
  id: string;
  url: string;
  caption?: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface HotelSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  city: string;
  country: string;
  address: string;
  latitude: number;
  longitude: number;
  starRating: number;
  propertyType: string;
  distanceFromCenterKm: number;
  cancellationPolicy: string;
  freeCancellationHours: number;
  breakfastIncluded: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  startingPrice: number;
  avgRating: number;
  reviewCount: number;
  primaryImage: string;
  images: HotelImage[];
  amenities: string[];
  amenitySlugs: string[];
  isWishlisted?: boolean;
}

export interface Room {
  id: string;
  hotelId: string;
  name: string;
  type: "STANDARD" | "DELUXE" | "PREMIUM" | "SUITE";
  description: string;
  bedType: string;
  maxGuests: number;
  sizeSqFt: number;
  pricePerNight: number;
  totalInventory: number;
  availableRooms: number;
  amenities: string[];
  imageUrl: string;
  cancellationPolicy: string;
}

export interface Review {
  id: string;
  overallRating: number;
  cleanlinessRating: number;
  serviceRating: number;
  locationRating: number;
  valueRating: number;
  comment: string;
  isVerified: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
}

export interface HotelDetail extends Omit<HotelSummary, "amenities" | "amenitySlugs"> {
  contactEmail: string;
  contactPhone: string;
  amenities: Array<{ id: string; name: string; slug: string; icon: string; category: string }>;
  rooms: Room[];
  reviews: Review[];
  categoryRatings: {
    cleanliness: number;
    service: number;
    location: number;
    value: number;
  };
}

export interface Booking {
  id: string;
  bookingCode: string;
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  roomsCount: number;
  adults: number;
  children: number;
  roomPriceTotal: number;
  taxes: number;
  serviceFee: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
  specialRequests?: string | null;
  createdAt: string;
  hotel: {
    id: string;
    name: string;
    slug: string;
    city: string;
    country: string;
    address: string;
    cancellationPolicy: string;
    freeCancellationHours: number;
    images?: HotelImage[];
  };
  room: {
    id: string;
    name: string;
    type: string;
    bedType: string;
    pricePerNight: number;
  };
  guests: Array<{ fullName: string; email: string; phone: string }>;
  payment?: {
    id: string;
    amount: number;
    method: string;
    transactionRef: string;
    maskedDetails?: string | null;
    status: string;
    paidAt?: string | null;
  } | null;
  cancellation?: {
    id: string;
    reason: string;
    refundAmount: number;
    cancellationFee: number;
    refundStatus: string;
    cancelledAt: string;
  } | null;
  refundPreview?: {
    refundAmount: number;
    cancellationFee: number;
    refundEligible: boolean;
  } | null;
}

export interface Destination {
  city: string;
  country: string;
  hotelCount: number;
  startingPrice: number;
  imageUrl: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minBookingAmount: number;
  maxDiscount?: number | null;
}
