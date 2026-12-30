import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { Briefcase, Buildings, Heart } from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";

interface NavbarProps {
  onOpenAuth: (tab: "login" | "register") => void;
}

export function Navbar({ onOpenAuth }: NavbarProps) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { label: "Hotels", to: "/hotels" },
    { label: "Destinations", to: "/destinations" },
    { label: "Offers", to: "/offers" },
    { label: "About", to: "/about" },
    { label: "Support", to: "/help" },
  ];

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-[#051322] text-white border-b border-white/10 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#008cff] to-[#065af3] flex items-center justify-center shadow-sm">
            <Buildings className="w-5 h-5 text-white" weight="duotone" />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xl font-black tracking-tight text-white">stay</span>
            <span className="px-1.5 py-0.5 rounded bg-[#eb2026] text-white text-sm font-black tracking-tight leading-none">
              ease
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 h-full">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`h-full inline-flex items-center text-xs font-semibold uppercase tracking-wide border-b-2 transition-colors ${
                  active
                    ? "border-[#008cff] text-[#008cff]"
                    : "border-transparent text-slate-300 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user && (
            <Link
              to="/dashboard"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition"
            >
              <Briefcase className="w-4 h-4 text-[#008cff]" weight="duotone" />
              My Trips
            </Link>
          )}
          {!user ? (
            <button
              onClick={() => onOpenAuth("login")}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#53b2fe] to-[#065af3] hover:opacity-95 text-white text-xs font-bold shadow-sm transition"
            >
              <UserIcon className="w-3.5 h-3.5" />
              Login or Create Account
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/wishlist"
                aria-label="Saved Wishlist"
                className="p-2 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-white/10 transition"
                title="Saved Properties"
              >
                <Heart className="w-4 h-4" weight="duotone" />
              </Link>
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 transition"
                >
                  <div className="w-6 h-6 rounded-full bg-[#008cff] text-white text-xs font-bold flex items-center justify-center">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-semibold text-white max-w-[110px] truncate">
                    Hi {user.name.split(" ")[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                </button>

                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 py-1.5 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="w-4 h-4 text-slate-400" />
                      My Trips & Profile
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Heart className="w-4 h-4 text-slate-400" />
                      Saved Properties
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#006ce4] hover:bg-blue-50"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Admin Console
                      </Link>
                    )}
                    <div className="border-t border-slate-100 my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#051322] px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            {!user ? (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth("login");
                }}
                className="w-full py-2.5 text-sm font-bold bg-gradient-to-r from-[#53b2fe] to-[#065af3] text-white rounded-lg"
              >
                Login or Create Account
              </button>
            ) : (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-200"
                >
                  <UserIcon className="w-4 h-4" /> My Trips
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-200"
                >
                  <Heart className="w-4 h-4" weight="duotone" /> Saved
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-[#53b2fe]"
                  >
                    <ShieldCheck className="w-4 h-4" /> Admin Console
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-left px-3 py-2 text-sm font-semibold text-rose-400"
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
