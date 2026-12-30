# StayEase — Commercial Hotel Booking Platform

StayEase is a full-stack hotel booking platform built with **React + Vite + TypeScript + Tailwind CSS**, **Node.js + Express**, and **Prisma ORM** (SQLite for zero-config local dev, PostgreSQL-ready for production).

## Features

- **Premium Homepage**: Hero search widget (destination, check-in/out, rooms, adults, children), popular destinations, recommended hotels, trending properties, budget & luxury sections, beach resorts, mountain stays, special promo coupons, recently viewed hotels, testimonials, and newsletter.
- **Hotel Search, Filters & Sorting**: Filter by price range, star rating, guest rating, hotel type, free cancellation, breakfast included, and facilities; sort by recommended, lowest/highest price, highest rated, or most reviewed with pagination.
- **Hotel Details & Interactive Map**: Photo gallery, facilities grid, Leaflet interactive map, room selection (Standard, Deluxe, Premium, Suite) with live per-night inventory, and verified guest reviews.
- **5-Step Booking & Sandbox Payment**: Stay confirmation, guest details, server-calculated price breakdown with promo codes (`WELCOME15`, `LUXURY20`, `WEEKEND10`), sandbox payment (UPI, Credit/Debit Card, Net Banking, Wallet), confirmation with unique Booking ID, and downloadable receipt.
- **Transactional Double-Booking Prevention**: Atomic `RoomInventory` decrement inside `prisma.$transaction` prevents concurrent overbooking.
- **User Dashboard & Wishlist**: Upcoming/past/cancelled bookings, cancellation & refund calculator, wishlist, payment history, notifications, profile editing, and password management.
- **Admin Console & Analytics**: Revenue & booking KPIs, monthly series, popular hotels, hotel/room CRUD, booking management, and user activation controls.
- **AI Hotel Concierge**: Chat assistant backed by live database inventory, pricing, and policies.

## Demo Accounts

- **Guest**: `guest@stayease.com` / `Guest@123`
- **Admin**: `admin@stayease.com` / `Admin@123`

## Setup & Running Locally

### 1. Backend (`server/`)
```bash
cd server
npm install
npx prisma db push
npm run db:seed
npm run dev
```
Runs at `http://localhost:4000`.

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Runs at `http://localhost:5173` (proxies `/api` to `http://localhost:4000`).

### 3. Tests
```bash
cd server
npm test
```
