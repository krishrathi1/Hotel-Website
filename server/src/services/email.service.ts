import nodemailer from "nodemailer";
import { prisma } from "../lib/prisma.js";

const transporter =
  process.env.SMTP_HOST && process.env.SMTP_USER
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })
    : null;

export async function sendAndRecordNotification(params: {
  userId: string;
  toEmail: string;
  type: string;
  title: string;
  message: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      channel: "EMAIL",
    },
  });

  if (transporter) {
    try {
      await transporter.sendMail({
        from: '"StayEase" <no-reply@stayease.com>',
        to: params.toEmail,
        subject: params.title,
        text: params.message,
      });
    } catch (err) {
      console.warn("SMTP send failed, recorded in DB:", err);
    }
  }

  return notification;
}
