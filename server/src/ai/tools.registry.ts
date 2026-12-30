export const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "search_hotels",
      description:
        "Search available hotels from the StayEase database using destination, dates, guests, budget, star rating, hotel type, or amenities.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string", description: "City or country name (e.g. Goa, Delhi, Jaipur, Bali)" },
          check_in: { type: "string", description: "Check-in date YYYY-MM-DD" },
          check_out: { type: "string", description: "Check-out date YYYY-MM-DD" },
          adults: { type: "number" },
          children: { type: "number" },
          rooms: { type: "number" },
          min_price: { type: "number" },
          max_price: { type: "number" },
          star_rating: { type: "number" },
          amenities: {
            type: "array",
            items: { type: "string" },
            description: "Amenity names or slugs like swimming-pool, free-wifi, spa, gym, parking",
          },
          hotel_type: { type: "string", description: "Hotel, Resort, Boutique, Villa, or Mountain Lodge" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_hotel_details",
      description: "Retrieve complete information about a specific hotel including rooms, amenities, reviews, and policies.",
      parameters: {
        type: "object",
        properties: {
          hotel_id: { type: "string", description: "Hotel ID or slug" },
        },
        required: ["hotel_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_room_availability",
      description: "Check live room inventory and capacity for a specific hotel room and date range.",
      parameters: {
        type: "object",
        properties: {
          hotel_id: { type: "string" },
          room_type_id: { type: "string" },
          check_in: { type: "string", description: "YYYY-MM-DD" },
          check_out: { type: "string", description: "YYYY-MM-DD" },
          rooms: { type: "number", default: 1 },
          adults: { type: "number", default: 2 },
          children: { type: "number", default: 0 },
        },
        required: ["hotel_id", "room_type_id", "check_in", "check_out"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compare_hotels",
      description: "Compare 2 to 4 hotels side by side on price, rating, location, facilities, room availability, and cancellation policy.",
      parameters: {
        type: "object",
        properties: {
          hotel_ids: {
            type: "array",
            items: { type: "string" },
            description: "List of hotel IDs to compare",
          },
          check_in: { type: "string" },
          check_out: { type: "string" },
          guests: { type: "number" },
        },
        required: ["hotel_ids"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_booking_price",
      description: "Calculate authoritative server-side booking price breakdown including taxes, service fees, and coupon discounts.",
      parameters: {
        type: "object",
        properties: {
          hotel_id: { type: "string" },
          room_type_id: { type: "string" },
          check_in: { type: "string" },
          check_out: { type: "string" },
          rooms: { type: "number", default: 1 },
          guests: { type: "number", default: 2 },
          coupon_code: { type: "string" },
        },
        required: ["hotel_id", "room_type_id", "check_in", "check_out"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_bookings",
      description: "Retrieve the authenticated user's bookings (optionally filtered by status).",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Optional: PENDING, CONFIRMED, COMPLETED, or CANCELLED" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_booking",
      description:
        "Create a pending hotel reservation hold AFTER the user has explicitly confirmed the booking summary. Requires authenticated user.",
      parameters: {
        type: "object",
        properties: {
          hotel_id: { type: "string" },
          room_type_id: { type: "string" },
          check_in: { type: "string" },
          check_out: { type: "string" },
          rooms: { type: "number", default: 1 },
          guests: { type: "number", default: 2 },
          special_requests: { type: "string" },
          coupon_code: { type: "string" },
        },
        required: ["hotel_id", "room_type_id", "check_in", "check_out"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cancel_booking",
      description:
        "Cancel an existing booking owned by the authenticated user AFTER explicit user confirmation.",
      parameters: {
        type: "object",
        properties: {
          booking_id: { type: "string", description: "Booking ID or bookingCode (e.g. SE-...)" },
          cancellation_reason: { type: "string" },
        },
        required: ["booking_id", "cancellation_reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_hotel_policies",
      description: "Retrieve check-in/out times, cancellation rules, pet/child/extra-guest policies, and payment requirements for a hotel.",
      parameters: {
        type: "object",
        properties: {
          hotel_id: { type: "string" },
        },
        required: ["hotel_id"],
      },
    },
  },
];
