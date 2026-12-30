import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";

interface AuthModalProps {
  open: boolean;
  initialTab: "login" | "register";
  onClose: () => void;
}

export function AuthModal({ open, initialTab, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const { toast } = useToast();
  const [mode, setMode] = useState<"login" | "register" | "forgot">(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialTab);
      setResetSent(false);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast(`Welcome back, ${user.name}!`, "success");
      onClose();
    } catch (err: any) {
      toast(err.response?.data?.error || "Login failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await register({ name, email, password, phone });
      toast(`Account created! Welcome, ${user.name}.`, "success");
      onClose();
    } catch (err: any) {
      toast(err.response?.data?.error || "Registration failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!resetSent) {
        const res = await api.post("/auth/forgot-password", { email });
        setResetSent(true);
        if (res.data.demoResetToken) {
          setResetToken(res.data.demoResetToken);
        }
        toast("Reset code generated (pre-filled for demo)", "info");
      } else {
        await api.post("/auth/reset-password", {
          email,
          token: resetToken,
          newPassword: password,
        });
        toast("Password reset! You can now log in.", "success");
        setMode("login");
        setResetSent(false);
      }
    } catch (err: any) {
      toast(err.response?.data?.error || "Failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-7 relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-extrabold text-slate-900 mb-1">
          {mode === "login"
            ? "Welcome back"
            : mode === "register"
            ? "Create your StayEase account"
            : "Reset your password"}
        </h2>
        <p className="text-sm text-slate-500 mb-5">
          {mode === "login"
            ? "Access your bookings, wishlist, and member offers."
            : mode === "register"
            ? "Join StayEase for exclusive rates and instant booking."
            : "Enter your email to receive a password reset code."}
        </p>

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={() => fillDemo("guest@stayease.com", "Guest@123")}
                className="flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Demo Guest
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin@stayease.com", "Admin@123")}
                className="flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700"
              >
                Demo Admin
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <button
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Log in"}
            </button>
            <p className="text-center text-xs text-slate-500">
              New to StayEase?{" "}
              <button
                type="button"
                onClick={() => setMode("register")}
                className="font-semibold text-brand-600 hover:underline"
              >
                Create an account
              </button>
            </p>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 000 0000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {submitting ? "Creating account..." : "Sign up"}
            </button>
            <p className="text-center text-xs text-slate-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-semibold text-brand-600 hover:underline"
              >
                Log in
              </button>
            </p>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            {resetSent && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Reset Code
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </>
            )}
            <button
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition"
            >
              {resetSent ? "Confirm Password Reset" : "Send Reset Code"}
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="w-full text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Back to login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
