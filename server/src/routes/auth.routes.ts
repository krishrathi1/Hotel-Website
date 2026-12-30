import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  type AuthRequest,
} from "../lib/auth.js";
import { sendAndRecordNotification } from "../services/email.service.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().optional(),
});

router.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email.toLowerCase() } });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await hashPassword(parsed.password);
    const verificationToken = crypto.randomBytes(20).toString("hex");

    const user = await prisma.user.create({
      data: {
        name: parsed.name.trim(),
        email: parsed.email.toLowerCase(),
        passwordHash,
        phone: parsed.phone?.trim() || null,
        role: "USER",
        emailVerified: false,
        verificationToken,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    await sendAndRecordNotification({
      userId: user.id,
      toEmail: user.email,
      type: "ACCOUNT",
      title: "Verify your StayEase email",
      message: `Welcome to StayEase! Your email verification code is: ${verificationToken}`,
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return res.status(201).json({ token, user, verificationToken });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0]?.message || "Invalid input" });
    }
    return res.status(500).json({ error: err.message || "Registration failed" });
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: "Your account has been deactivated. Contact support." });
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        emailVerified: user.emailVerified,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0]?.message || "Invalid input" });
    }
    return res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      emailVerified: true,
      avatarUrl: true,
      createdAt: true,
    },
  });
  return res.json({ user });
});

router.patch("/profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(80),
      phone: z.string().max(30).optional().nullable(),
    });
    const parsed = schema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { name: parsed.name.trim(), phone: parsed.phone?.trim() || null },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        avatarUrl: true,
      },
    });
    return res.json({ user });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Update failed" });
  }
});

router.post("/change-password", requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(6).max(100),
    });
    const parsed = schema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const valid = await verifyPassword(parsed.currentPassword, user.passwordHash);
    if (!valid) return res.status(400).json({ error: "Current password is incorrect" });

    const passwordHash = await hashPassword(parsed.newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    return res.json({ message: "Password updated successfully" });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to change password" });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      return res.json({ message: "If an account exists, a reset code has been sent." });
    }
    const resetToken = crypto.randomBytes(4).toString("hex").toUpperCase();
    const resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });
    await sendAndRecordNotification({
      userId: user.id,
      toEmail: user.email,
      type: "ACCOUNT",
      title: "StayEase Password Reset Code",
      message: `Your password reset code is ${resetToken}. It expires in 30 minutes.`,
    });
    return res.json({
      message: "Password reset code sent to your email.",
      demoResetToken: resetToken,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Invalid email" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      token: z.string().min(1),
      newPassword: z.string().min(6),
    });
    const parsed = schema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email.toLowerCase() } });
    if (
      !user ||
      !user.resetToken ||
      user.resetToken !== parsed.token.trim().toUpperCase() ||
      !user.resetTokenExpiry ||
      user.resetTokenExpiry < new Date()
    ) {
      return res.status(400).json({ error: "Invalid or expired reset code" });
    }
    const passwordHash = await hashPassword(parsed.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiry: null },
    });
    return res.json({ message: "Password has been reset successfully" });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Reset failed" });
  }
});

router.post("/verify-email", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: { emailVerified: true, verificationToken: null },
    select: { id: true, emailVerified: true },
  });
  return res.json({ message: "Email verified successfully", user });
});

export default router;
