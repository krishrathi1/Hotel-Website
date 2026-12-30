import { Link } from "react-router-dom";
import { Building2, Mail, Phone, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 text-white mb-4">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">StayEase</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Curated hotels, resorts, and boutique stays worldwide with transparent pricing,
            verified guest reviews, and instant booking confirmation.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            256-bit Encrypted Checkout
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/hotels" className="hover:text-white transition">All Stays</Link></li>
            <li><Link to="/destinations" className="hover:text-white transition">Popular Destinations</Link></li>
            <li><Link to="/offers" className="hover:text-white transition">Deals & Coupons</Link></li>
            <li><Link to="/hotels?propertyType=Resort" className="hover:text-white transition">Beach Resorts</Link></li>
            <li><Link to="/hotels?propertyType=Mountain+Lodge" className="hover:text-white transition">Mountain Stays</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">Company & Support</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/about" className="hover:text-white transition">About StayEase</Link></li>
            <li><Link to="/help" className="hover:text-white transition">Help Centre</Link></li>
            <li><Link to="/help#cancellation" className="hover:text-white transition">Cancellation & Refunds</Link></li>
            <li><Link to="/dashboard" className="hover:text-white transition">Manage Bookings</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">24/7 Concierge</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2 break-all">
              <Mail className="w-4 h-4 text-brand-400 shrink-0" />
              concierge@stayease.com
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-400" />
              +1 (800) 555-0199
            </li>
          </ul>
          <p className="text-xs text-slate-500 mt-4">
            Global HQ: 450 Market Street, Suite 1200, San Francisco, CA
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} StayEase Hospitality Technologies Inc. All rights reserved.</p>
          <div className="flex gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Cookie Preferences</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
