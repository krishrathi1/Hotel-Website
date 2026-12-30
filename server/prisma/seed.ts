import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const AMENITIES = [
  { name: "Free Wi-Fi", slug: "free-wifi", icon: "Wifi", category: "Connectivity" },
  { name: "Swimming Pool", slug: "swimming-pool", icon: "Waves", category: "Leisure" },
  { name: "Restaurant", slug: "restaurant", icon: "Utensils", category: "Dining" },
  { name: "Gym", slug: "gym", icon: "Dumbbell", category: "Fitness" },
  { name: "Parking", slug: "parking", icon: "Car", category: "Transport" },
  { name: "Room Service", slug: "room-service", icon: "BellRing", category: "Service" },
  { name: "Air Conditioning", slug: "air-conditioning", icon: "Wind", category: "Comfort" },
  { name: "Airport Shuttle", slug: "airport-shuttle", icon: "Plane", category: "Transport" },
  { name: "Laundry", slug: "laundry", icon: "Shirt", category: "Service" },
  { name: "Spa", slug: "spa", icon: "Sparkles", category: "Wellness" },
];

const HOTELS_DATA = [
  {
    name: "The Azure Sands Resort & Spa",
    slug: "the-azure-sands-resort-spa",
    description:
      "Perched along a private stretch of white sand in North Goa, The Azure Sands blends contemporary coastal architecture with warm Goan hospitality. Enjoy infinity pools overlooking the Arabian Sea, a world-class Ayurvedic spa, and sunset seafood dining.",
    city: "Goa",
    country: "India",
    address: "Calangute Beach Road, Candolim, Goa 403515",
    latitude: 15.5186,
    longitude: 73.7626,
    starRating: 5,
    propertyType: "Resort",
    distanceFromCenterKm: 2.1,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "concierge@azuresandsgoa.com",
    contactPhone: "+91 832 555 0190",
    isTrending: true,
    isFeatured: true,
    basePrice: 210,
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "gym", "parking", "room-service", "air-conditioning", "airport-shuttle", "spa"],
  },
  {
    name: "Palolem Coconut Grove Villas",
    slug: "palolem-coconut-grove-goa",
    description:
      "Intimate beachfront villas tucked under swaying palms in South Goa. Ideal for couples and slow travelers seeking serene ocean mornings and fresh coastal cuisine.",
    city: "Goa",
    country: "India",
    address: "Palolem Beach South End, Canacona, Goa 403702",
    latitude: 15.01,
    longitude: 74.0232,
    starRating: 4,
    propertyType: "Villa",
    distanceFromCenterKm: 3.4,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "stay@palolemgrove.com",
    contactPhone: "+91 832 555 0244",
    isTrending: false,
    isFeatured: false,
    basePrice: 138,
    images: [
      "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "restaurant", "air-conditioning", "parking", "laundry"],
  },
  {
    name: "Grand Imperial Palace Jaipur",
    slug: "grand-imperial-palace-jaipur",
    description:
      "A restored 19th-century heritage palace offering royal Rajasthani courtyards, hand-painted frescoes, lush Mughal gardens, and modern luxury suites just minutes from Hawa Mahal.",
    city: "Jaipur",
    country: "India",
    address: "Bhawani Singh Road, Rambagh, Jaipur 302005",
    latitude: 26.8982,
    longitude: 75.8082,
    starRating: 5,
    propertyType: "Hotel",
    distanceFromCenterKm: 1.4,
    cancellationPolicy: "MODERATE",
    freeCancellationHours: 24,
    breakfastIncluded: true,
    contactEmail: "stay@grandimperialjaipur.com",
    contactPhone: "+91 141 555 0144",
    isTrending: true,
    isFeatured: true,
    basePrice: 245,
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "gym", "parking", "room-service", "air-conditioning", "airport-shuttle", "laundry", "spa"],
  },
  {
    name: "Pink City Courtyard Boutique",
    slug: "pink-city-courtyard-jaipur",
    description:
      "A charming sandstone haveli converted into a modern boutique stay with rooftop chai terraces, sunlit arches, and curated cultural walks.",
    city: "Jaipur",
    country: "India",
    address: "MI Road, Panch Batti, Jaipur 302001",
    latitude: 26.9157,
    longitude: 75.8112,
    starRating: 4,
    propertyType: "Boutique",
    distanceFromCenterKm: 0.7,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "hello@pinkcitycourtyard.com",
    contactPhone: "+91 141 555 0310",
    isTrending: false,
    isFeatured: false,
    basePrice: 88,
    images: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "restaurant", "air-conditioning", "parking", "room-service"],
  },
  {
    name: "Himalayan Cedar Lodge & Chalets",
    slug: "himalayan-cedar-lodge-manali",
    description:
      "Wake up to snow-dusted Himalayan peaks and pine-scented mountain air. Featuring heated timber suites, fireplace lounges, guided treks, and farm-to-table Himachali cuisine.",
    city: "Manali",
    country: "India",
    address: "Old Manali Ridge, Himachal Pradesh 175131",
    latitude: 32.2432,
    longitude: 77.1892,
    starRating: 4,
    propertyType: "Mountain Lodge",
    distanceFromCenterKm: 2.8,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "hello@cedarlodgemanali.com",
    contactPhone: "+91 1902 555 0112",
    isTrending: true,
    isFeatured: false,
    basePrice: 125,
    images: [
      "https://images.unsplash.com/photo-1518733057094-95b53143d2a7?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "restaurant", "parking", "room-service", "laundry", "spa"],
  },
  {
    name: "Shimla Alpine Ridge Retreat",
    slug: "shimla-alpine-ridge-retreat",
    description:
      "Colonial-era mountain sanctuary surrounded by deodar forests with panoramic valley decks, heated indoor pool, and evening bonfire dining.",
    city: "Shimla",
    country: "India",
    address: "Mashobra Valley Road, Shimla 171007",
    latitude: 31.1292,
    longitude: 77.2294,
    starRating: 5,
    propertyType: "Mountain Lodge",
    distanceFromCenterKm: 4.5,
    cancellationPolicy: "MODERATE",
    freeCancellationHours: 24,
    breakfastIncluded: true,
    contactEmail: "concierge@shimlaalpine.com",
    contactPhone: "+91 177 555 0192",
    isTrending: false,
    isFeatured: true,
    basePrice: 175,
    images: [
      "https://images.unsplash.com/photo-1506059612708-99d6c258160e?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1518733057094-95b53143d2a7?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "gym", "parking", "spa"],
  },
  {
    name: "The Skyline Harbour Mumbai",
    slug: "the-skyline-harbour-mumbai",
    description:
      "An iconic luxury business and leisure hotel overlooking Marine Drive. Features a rooftop infinity pool, Michelin-inspired dining, express airport transfers, and soundproofed rooms.",
    city: "Mumbai",
    country: "India",
    address: "Marine Drive, Nariman Point, Mumbai 400021",
    latitude: 18.9281,
    longitude: 72.8226,
    starRating: 5,
    propertyType: "Hotel",
    distanceFromCenterKm: 0.8,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "reservations@skylineharbour.com",
    contactPhone: "+91 22 5550 1800",
    isTrending: false,
    isFeatured: true,
    basePrice: 270,
    images: [
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "gym", "parking", "room-service", "air-conditioning", "airport-shuttle", "laundry", "spa"],
  },
  {
    name: "Bandra West Studio Suites",
    slug: "bandra-west-studio-mumbai",
    description:
      "Contemporary city suites steps from Bandra's best cafes and Pali Hill. High-speed fiber Wi-Fi, ergonomic workspaces, and express check-in.",
    city: "Mumbai",
    country: "India",
    address: "16th Road, Bandra West, Mumbai 400050",
    latitude: 19.0607,
    longitude: 72.8362,
    starRating: 4,
    propertyType: "Boutique",
    distanceFromCenterKm: 3.1,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: false,
    contactEmail: "hello@bandrastudios.com",
    contactPhone: "+91 22 5550 1988",
    isTrending: false,
    isFeatured: false,
    basePrice: 115,
    images: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "gym", "parking", "air-conditioning", "laundry"],
  },
  {
    name: "Urban Nest Boutique Stay",
    slug: "urban-nest-boutique-bengaluru",
    description:
      "Smart, minimalist, and budget-friendly boutique hotel in the heart of Indiranagar. Perfect for solo travelers, digital nomads, and weekend explorers seeking high-speed Wi-Fi and artisan coffee.",
    city: "Bengaluru",
    country: "India",
    address: "100 Feet Road, Indiranagar, Bengaluru 560038",
    latitude: 12.9784,
    longitude: 77.6408,
    starRating: 3,
    propertyType: "Boutique",
    distanceFromCenterKm: 1.9,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: false,
    contactEmail: "frontdesk@urbannestblr.com",
    contactPhone: "+91 80 5550 1234",
    isTrending: false,
    isFeatured: false,
    basePrice: 68,
    images: [
      "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "parking", "air-conditioning", "laundry"],
  },
  {
    name: "Lakeview Heritage Suites Udaipur",
    slug: "lakeview-heritage-suites-udaipur",
    description:
      "Set beside tranquil Lake Pichola with panoramic views of the City Palace, Lakeview Heritage Suites offers private boat transfers, rooftop candlelit dining, and marble-clad suites.",
    city: "Udaipur",
    country: "India",
    address: "Pichola Lakefront, Udaipur 313001",
    latitude: 24.5764,
    longitude: 73.6805,
    starRating: 5,
    propertyType: "Boutique",
    distanceFromCenterKm: 0.6,
    cancellationPolicy: "MODERATE",
    freeCancellationHours: 24,
    breakfastIncluded: true,
    contactEmail: "stay@lakeviewudaipur.com",
    contactPhone: "+91 294 555 0177",
    isTrending: true,
    isFeatured: true,
    basePrice: 230,
    images: [
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "room-service", "air-conditioning", "airport-shuttle", "spa"],
  },
  {
    name: "Ubud Canopy Villas & Retreat",
    slug: "ubud-canopy-villas-bali",
    description:
      "Hidden amidst emerald rice terraces in Ubud, each private villa features a plunge pool, open-air rain shower, daily floating breakfast, and complimentary yoga pavilions.",
    city: "Bali",
    country: "Indonesia",
    address: "Jalan Raya Sanggingan, Ubud, Bali 80571",
    latitude: -8.4979,
    longitude: 115.2528,
    starRating: 5,
    propertyType: "Villa",
    distanceFromCenterKm: 3.2,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "hello@ubudcanopyvillas.com",
    contactPhone: "+62 361 555 0199",
    isTrending: true,
    isFeatured: true,
    basePrice: 195,
    images: [
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "air-conditioning", "airport-shuttle", "spa"],
  },
  {
    name: "The Capital Comfort Inn",
    slug: "the-capital-comfort-inn-delhi",
    description:
      "Modern, well-connected city hotel near Connaught Place. Ideal for families and business travelers looking for clean rooms, metro access, and 24-hour dining at great value.",
    city: "New Delhi",
    country: "India",
    address: "Janpath Lane, Connaught Place, New Delhi 110001",
    latitude: 28.6289,
    longitude: 77.2195,
    starRating: 4,
    propertyType: "Hotel",
    distanceFromCenterKm: 0.5,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "desk@capitalcomfortdelhi.com",
    contactPhone: "+91 11 5550 1420",
    isTrending: false,
    isFeatured: false,
    basePrice: 92,
    images: [
      "https://images.unsplash.com/photo-1568495248636-6432b97bd949?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "restaurant", "gym", "parking", "room-service", "air-conditioning", "airport-shuttle", "laundry"],
  },
  {
    name: "Coral Atoll Overwater Resort",
    slug: "coral-atoll-overwater-maldives",
    description:
      "Turquoise lagoon overwater bungalows with glass floor panels, direct coral reef snorkeling, sunset dolphin cruises, and private overwater dining.",
    city: "Maldives",
    country: "Maldives",
    address: "South Ari Atoll, Maldives 00090",
    latitude: 3.635,
    longitude: 72.8333,
    starRating: 5,
    propertyType: "Resort",
    distanceFromCenterKm: 12.0,
    cancellationPolicy: "STRICT",
    freeCancellationHours: 72,
    breakfastIncluded: true,
    contactEmail: "concierge@coralatoll.mv",
    contactPhone: "+960 555 0188",
    isTrending: true,
    isFeatured: true,
    basePrice: 420,
    images: [
      "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "room-service", "air-conditioning", "airport-shuttle", "spa"],
  },
  {
    name: "Maison Lumiere Paris",
    slug: "maison-lumiere-paris",
    description:
      "Elegant Parisian boutique hotel in Saint-Germain-des-Prés with wrought-iron balconies, artisan patisserie breakfast, and views toward the Eiffel Tower.",
    city: "Paris",
    country: "France",
    address: "24 Rue Jacob, 75006 Paris, France",
    latitude: 48.8551,
    longitude: 2.3338,
    starRating: 4,
    propertyType: "Boutique",
    distanceFromCenterKm: 1.1,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "bonjour@maisonlumiere.fr",
    contactPhone: "+33 1 55 50 18 20",
    isTrending: true,
    isFeatured: false,
    basePrice: 285,
    images: [
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "restaurant", "room-service", "air-conditioning", "airport-shuttle", "laundry"],
  },
  {
    name: "Palm Crescent Marina Hotel",
    slug: "palm-crescent-marina-dubai",
    description:
      "Skyline luxury along Dubai Marina featuring a temperature-controlled infinity pool, private beach club access, desert safari concierge, and limousine transfers.",
    city: "Dubai",
    country: "UAE",
    address: "Al Mamsha Street, Dubai Marina, Dubai",
    latitude: 25.0772,
    longitude: 55.1333,
    starRating: 5,
    propertyType: "Resort",
    distanceFromCenterKm: 2.5,
    cancellationPolicy: "MODERATE",
    freeCancellationHours: 24,
    breakfastIncluded: true,
    contactEmail: "stay@palmcrescentdubai.ae",
    contactPhone: "+971 4 555 0199",
    isTrending: false,
    isFeatured: true,
    basePrice: 310,
    images: [
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "gym", "parking", "room-service", "air-conditioning", "airport-shuttle", "spa"],
  },
  {
    name: "Backwater Serenity House & Spa",
    slug: "backwater-serenity-kochi",
    description:
      "Peaceful waterfront retreat overlooking Kerala's lush backwaters. Includes sunset shikara cruises, traditional Ayurvedic therapies, and spice-infused cuisine.",
    city: "Kochi",
    country: "India",
    address: "Fort Kochi Waterfront, Ernakulam, Kerala 682001",
    latitude: 9.9658,
    longitude: 76.2421,
    starRating: 4,
    propertyType: "Resort",
    distanceFromCenterKm: 1.8,
    cancellationPolicy: "FLEXIBLE",
    freeCancellationHours: 48,
    breakfastIncluded: true,
    contactEmail: "hello@backwaterserenity.in",
    contactPhone: "+91 484 555 0165",
    isTrending: false,
    isFeatured: false,
    basePrice: 112,
    images: [
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80",
    ],
    amenitySlugs: ["free-wifi", "swimming-pool", "restaurant", "parking", "air-conditioning", "spa"],
  },
];

const ROOM_TEMPLATES = [
  {
    type: "STANDARD",
    name: "Standard Queen Room",
    description: "Cozy, thoughtfully designed room with plush bedding, work desk, and smart TV.",
    bedType: "1 Queen Bed",
    maxGuests: 2,
    sizeSqFt: 260,
    multiplier: 1.0,
    totalInventory: 8,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Smart TV", "Coffee Maker"],
    imageUrl: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "DELUXE",
    name: "Deluxe King Balcony Room",
    description: "Spacious room featuring a private balcony, rain shower, and curated minibar.",
    bedType: "1 King Bed",
    maxGuests: 3,
    sizeSqFt: 360,
    multiplier: 1.35,
    totalInventory: 6,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Private Balcony", "Minibar", "Rain Shower"],
    imageUrl: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "PREMIUM",
    name: "Premium Panoramic Room",
    description: "Elevated floor accommodation with floor-to-ceiling views, lounge access, and soaking tub.",
    bedType: "1 King Bed + Sofa Bed",
    maxGuests: 4,
    sizeSqFt: 480,
    multiplier: 1.75,
    totalInventory: 5,
    amenities: ["Free Wi-Fi", "Club Lounge Access", "Soaking Tub", "Espresso Machine", "24h Room Service"],
    imageUrl: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "SUITE",
    name: "Executive Presidential Suite",
    description: "Separate living room, dining area, walk-in wardrobe, and dedicated butler service.",
    bedType: "1 California King Bed",
    maxGuests: 4,
    sizeSqFt: 760,
    multiplier: 2.4,
    totalInventory: 3,
    amenities: ["Free Wi-Fi", "Separate Living Area", "Butler Service", "Jacuzzi", "Airport Transfer"],
    imageUrl: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80",
  },
];

const REVIEW_COMMENTS = [
  "Exceptional stay! Check-in was seamless, rooms were spotless, and the staff went above and beyond.",
  "Loved the atmosphere, breakfast spread, and location. Would definitely book again on StayEase!",
  "Stunning views from the balcony and super responsive concierge. Worth every dollar.",
  "Very comfortable beds, fast Wi-Fi for remote work, and peaceful surroundings.",
  "Great value for money. Walking distance to local attractions and restaurants.",
];

async function main() {
  console.log("Seeding StayEase database with rich dummy dataset...");

  await prisma.notification.deleteMany();
  await prisma.cancellation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bookingGuest.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.roomInventory.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hotelAmenity.deleteMany();
  await prisma.hotelImage.deleteMany();
  await prisma.hotel.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.user.deleteMany();

  const guestHash = await bcrypt.hash("Guest@123", 10);
  const adminHash = await bcrypt.hash("Admin@123", 10);

  const demoGuest = await prisma.user.create({
    data: {
      name: "Aarav Sharma",
      email: "guest@stayease.com",
      passwordHash: guestHash,
      phone: "+91 98765 43210",
      role: "USER",
      emailVerified: true,
    },
  });

  const extraUsers = await Promise.all([
    prisma.user.create({ data: { name: "Priya Nair", email: "priya@stayease.com", passwordHash: guestHash, phone: "+91 98111 22334", role: "USER", emailVerified: true } }),
    prisma.user.create({ data: { name: "Rohan Mehta", email: "rohan@stayease.com", passwordHash: guestHash, phone: "+91 98222 33445", role: "USER", emailVerified: true } }),
    prisma.user.create({ data: { name: "Elena Vance", email: "elena@stayease.com", passwordHash: guestHash, phone: "+1 415 555 0133", role: "USER", emailVerified: true } }),
    prisma.user.create({ data: { name: "Marcus Chen", email: "marcus@stayease.com", passwordHash: guestHash, phone: "+1 212 555 0184", role: "USER", emailVerified: true } }),
    prisma.user.create({ data: { name: "Ananya Roy", email: "ananya@stayease.com", passwordHash: guestHash, phone: "+91 98333 44556", role: "USER", emailVerified: true } }),
  ]);

  await prisma.user.create({
    data: {
      name: "StayEase Admin",
      email: "admin@stayease.com",
      passwordHash: adminHash,
      phone: "+1 800 555 0100",
      role: "ADMIN",
      emailVerified: true,
    },
  });

  const allReviewers = [demoGuest, ...extraUsers];

  const amenityMap = new Map<string, string>();
  for (const a of AMENITIES) {
    const created = await prisma.amenity.create({ data: a });
    amenityMap.set(a.slug, created.id);
  }

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 180);

  await prisma.coupon.createMany({
    data: [
      { code: "WELCOME15", description: "15% off on your first StayEase booking (up to $80)", discountType: "PERCENT", discountValue: 15, minBookingAmount: 80, maxDiscount: 80, validTo: futureDate, isActive: true, usageCount: 42 },
      { code: "LUXURY20", description: "20% off on luxury stays over $300 (up to $150)", discountType: "PERCENT", discountValue: 20, minBookingAmount: 300, maxDiscount: 150, validTo: futureDate, isActive: true, usageCount: 19 },
      { code: "WEEKEND10", description: "Flat $25 instant discount on weekend getaways", discountType: "FLAT", discountValue: 25, minBookingAmount: 100, validTo: futureDate, isActive: true, usageCount: 64 },
      { code: "SUMMER25", description: "25% off resort & villa escapes (up to $120)", discountType: "PERCENT", discountValue: 25, minBookingAmount: 200, maxDiscount: 120, validTo: futureDate, isActive: true, usageCount: 31 },
      { code: "STAY50", description: "Flat $50 off on 4+ night bookings over $350", discountType: "FLAT", discountValue: 50, minBookingAmount: 350, validTo: futureDate, isActive: true, usageCount: 12 },
      { code: "FAMILY12", description: "12% off family rooms & suites (up to $75)", discountType: "PERCENT", discountValue: 12, minBookingAmount: 150, maxDiscount: 75, validTo: futureDate, isActive: true, usageCount: 27 },
    ],
  });

  const today = new Date();
  const dateStrings: string[] = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() + i);
    dateStrings.push(d.toISOString().slice(0, 10));
  }

  const createdHotels: Array<{ id: string; name: string; policy: string; rooms: Array<{ id: string; pricePerNight: number }> }> = [];

  for (let hIdx = 0; hIdx < HOTELS_DATA.length; hIdx++) {
    const h = HOTELS_DATA[hIdx];
    const hotel = await prisma.hotel.create({
      data: {
        name: h.name,
        slug: h.slug,
        description: h.description,
        city: h.city,
        country: h.country,
        address: h.address,
        latitude: h.latitude,
        longitude: h.longitude,
        starRating: h.starRating,
        propertyType: h.propertyType,
        distanceFromCenterKm: h.distanceFromCenterKm,
        cancellationPolicy: h.cancellationPolicy,
        freeCancellationHours: h.freeCancellationHours,
        breakfastIncluded: h.breakfastIncluded,
        contactEmail: h.contactEmail,
        contactPhone: h.contactPhone,
        isTrending: h.isTrending,
        isFeatured: h.isFeatured,
        images: {
          create: h.images.map((url, idx) => ({
            url,
            caption: `${h.name} View ${idx + 1}`,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
        amenities: {
          create: h.amenitySlugs
            .filter((s) => amenityMap.has(s))
            .map((s) => ({ amenityId: amenityMap.get(s)! })),
        },
      },
    });

    const roomsForHotel: Array<{ id: string; pricePerNight: number }> = [];
    for (const rt of ROOM_TEMPLATES) {
      const price = Math.round(h.basePrice * rt.multiplier);
      const room = await prisma.room.create({
        data: {
          hotelId: hotel.id,
          name: rt.name,
          type: rt.type,
          description: rt.description,
          bedType: rt.bedType,
          maxGuests: rt.maxGuests,
          sizeSqFt: rt.sizeSqFt,
          pricePerNight: price,
          totalInventory: rt.totalInventory,
          amenitiesJson: JSON.stringify(rt.amenities),
          imageUrl: rt.imageUrl,
          cancellationPolicy: h.cancellationPolicy,
        },
      });

      await prisma.roomInventory.createMany({
        data: dateStrings.map((date) => ({
          roomId: room.id,
          date,
          availableRooms: rt.totalInventory,
        })),
      });

      roomsForHotel.push({ id: room.id, pricePerNight: price });
    }

    // 3-4 verified reviews per hotel
    const reviewData = [0, 1, 2].map((rIdx) => {
      const reviewer = allReviewers[(hIdx + rIdx) % allReviewers.length];
      const baseScore = h.starRating >= 5 ? 4.8 : h.starRating === 4 ? 4.5 : 4.2;
      const rating = Math.min(5, Math.round((baseScore + (rIdx === 0 ? 0.2 : -0.1)) * 10) / 10);
      return {
        userId: reviewer.id,
        hotelId: hotel.id,
        overallRating: rating,
        cleanlinessRating: Math.min(5, rating + 0.1),
        serviceRating: rating,
        locationRating: Math.min(5, rating + 0.1),
        valueRating: Math.max(3.8, rating - 0.1),
        comment: `${REVIEW_COMMENTS[(hIdx + rIdx) % REVIEW_COMMENTS.length]} (${h.name})`,
        isVerified: true,
      };
    });
    await prisma.review.createMany({ data: reviewData });

    createdHotels.push({ id: hotel.id, name: hotel.name, policy: h.cancellationPolicy, rooms: roomsForHotel });
  }

  // Wishlist for demoGuest
  await prisma.wishlist.createMany({
    data: [0, 2, 6, 9, 10].map((idx) => ({
      userId: demoGuest.id,
      hotelId: createdHotels[idx].id,
    })),
  });

  // Create 20+ bookings across multiple months for rich analytics & user dashboard
  const sampleBookings = [
    { user: demoGuest, hIdx: 0, rIdx: 1, checkIn: dateStrings[8], checkOut: dateStrings[11], nights: 3, status: "CONFIRMED", method: "UPI", code: "SE-GOA101-8842" },
    { user: demoGuest, hIdx: 4, rIdx: 0, checkIn: dateStrings[18], checkOut: dateStrings[21], nights: 3, status: "CONFIRMED", method: "CREDIT_CARD", code: "SE-MNL302-1194" },
    { user: demoGuest, hIdx: 2, rIdx: 2, checkIn: "2026-11-10", checkOut: "2026-11-13", nights: 3, status: "COMPLETED", method: "CREDIT_CARD", code: "SE-JAI202-4410" },
    { user: demoGuest, hIdx: 8, rIdx: 0, checkIn: "2026-10-04", checkOut: "2026-10-06", nights: 2, status: "COMPLETED", method: "WALLET", code: "SE-BLR105-7721" },
    { user: demoGuest, hIdx: 10, rIdx: 1, checkIn: dateStrings[25], checkOut: dateStrings[28], nights: 3, status: "CANCELLED", method: "UPI", code: "SE-BAL901-3310" },
    { user: extraUsers[0], hIdx: 6, rIdx: 3, checkIn: "2026-09-12", checkOut: "2026-09-15", nights: 3, status: "COMPLETED", method: "CREDIT_CARD", code: "SE-MUM801-5520" },
    { user: extraUsers[1], hIdx: 9, rIdx: 2, checkIn: "2026-09-20", checkOut: "2026-09-24", nights: 4, status: "COMPLETED", method: "NET_BANKING", code: "SE-UDR404-6612" },
    { user: extraUsers[2], hIdx: 12, rIdx: 3, checkIn: "2026-10-14", checkOut: "2026-10-18", nights: 4, status: "COMPLETED", method: "CREDIT_CARD", code: "SE-MLD707-9901" },
    { user: extraUsers[3], hIdx: 13, rIdx: 1, checkIn: "2026-11-02", checkOut: "2026-11-06", nights: 4, status: "COMPLETED", method: "DEBIT_CARD", code: "SE-PAR303-2204" },
    { user: extraUsers[4], hIdx: 14, rIdx: 2, checkIn: "2026-11-18", checkOut: "2026-11-22", nights: 4, status: "COMPLETED", method: "CREDIT_CARD", code: "SE-DXB505-7789" },
    { user: extraUsers[0], hIdx: 0, rIdx: 2, checkIn: "2026-12-05", checkOut: "2026-12-09", nights: 4, status: "COMPLETED", method: "UPI", code: "SE-GOA210-1122" },
    { user: extraUsers[1], hIdx: 5, rIdx: 1, checkIn: "2026-12-12", checkOut: "2026-12-15", nights: 3, status: "COMPLETED", method: "CREDIT_CARD", code: "SE-SHM601-3344" },
    { user: extraUsers[2], hIdx: 10, rIdx: 3, checkIn: dateStrings[5], checkOut: dateStrings[9], nights: 4, status: "CONFIRMED", method: "CREDIT_CARD", code: "SE-BAL882-5566" },
    { user: extraUsers[3], hIdx: 12, rIdx: 2, checkIn: dateStrings[12], checkOut: dateStrings[16], nights: 4, status: "CONFIRMED", method: "CREDIT_CARD", code: "SE-MLD912-7788" },
    { user: extraUsers[4], hIdx: 3, rIdx: 0, checkIn: dateStrings[15], checkOut: dateStrings[17], nights: 2, status: "PENDING", method: "UPI", code: "SE-JAI115-9900" },
    { user: extraUsers[0], hIdx: 7, rIdx: 1, checkIn: dateStrings[20], checkOut: dateStrings[22], nights: 2, status: "CANCELLED", method: "NET_BANKING", code: "SE-MUM442-1234" },
    { user: extraUsers[1], hIdx: 15, rIdx: 1, checkIn: dateStrings[6], checkOut: dateStrings[9], nights: 3, status: "CONFIRMED", method: "UPI", code: "SE-KOC771-4567" },
    { user: extraUsers[2], hIdx: 11, rIdx: 0, checkIn: "2026-12-20", checkOut: "2026-12-23", nights: 3, status: "COMPLETED", method: "WALLET", code: "SE-DEL309-8901" },
  ];

  for (const sb of sampleBookings) {
    const h = createdHotels[sb.hIdx];
    const r = h.rooms[sb.rIdx];
    const sub = r.pricePerNight * sb.nights;
    const tax = Math.round(sub * 0.12 * 100) / 100;
    const fee = Math.round(sub * 0.05 * 100) / 100;
    const tot = Math.round((sub + tax + fee) * 100) / 100;

    const created = await prisma.booking.create({
      data: {
        bookingCode: sb.code,
        userId: sb.user.id,
        hotelId: h.id,
        roomId: r.id,
        checkIn: sb.checkIn,
        checkOut: sb.checkOut,
        nights: sb.nights,
        roomsCount: 1,
        adults: 2,
        children: 0,
        roomPriceTotal: sub,
        taxes: tax,
        serviceFee: fee,
        discountAmount: 0,
        totalAmount: tot,
        status: sb.status,
        guests: {
          create: {
            fullName: sb.user.name,
            email: sb.user.email,
            phone: sb.user.phone || "+1 555 000 0000",
            isPrimary: true,
          },
        },
        payment: {
          create: {
            amount: tot,
            currency: "USD",
            method: sb.method,
            provider: "StayEase Sandbox",
            transactionRef: `TXN-${sb.code}`,
            maskedDetails: sb.method === "UPI" ? `${sb.user.name.split(" ")[0].toLowerCase()}@okaxis` : "VISA •••• 4242",
            status: sb.status === "CANCELLED" ? "REFUNDED" : sb.status === "PENDING" ? "PENDING" : "SUCCEEDED",
            paidAt: new Date(),
          },
        },
      },
    });

    if (sb.status === "CANCELLED") {
      await prisma.cancellation.create({
        data: {
          bookingId: created.id,
          userId: sb.user.id,
          reason: "Schedule change",
          refundAmount: tot,
          cancellationFee: 0,
          refundStatus: "PROCESSED",
        },
      });
    }
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: demoGuest.id,
        type: "BOOKING_CONFIRMED",
        title: "Booking Confirmed: SE-GOA101-8842",
        message: "Your 3-night stay at The Azure Sands Resort & Spa is confirmed.",
        channel: "EMAIL",
      },
      {
        userId: demoGuest.id,
        type: "BOOKING_CONFIRMED",
        title: "Booking Confirmed: SE-MNL302-1194",
        message: "Your 3-night mountain getaway at Himalayan Cedar Lodge & Chalets is confirmed.",
        channel: "EMAIL",
      },
      {
        userId: demoGuest.id,
        type: "REFUND_PROCESSED",
        title: "Refund Processed: SE-BAL901-3310",
        message: "Your full refund for Ubud Canopy Villas & Retreat has been processed.",
        channel: "EMAIL",
      },
    ],
  });

  console.log(`Seed completed! Created ${createdHotels.length} hotels, ${createdHotels.length * 4} rooms, ${sampleBookings.length} bookings.`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
