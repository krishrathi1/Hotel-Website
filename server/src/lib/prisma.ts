import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

if (process.env.VERCEL && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"))) {
  const tmpDb = "/tmp/dev.db";
  if (!fs.existsSync(tmpDb)) {
    const candidates = [
      path.resolve(process.cwd(), "server/prisma/dev.db"),
      path.resolve(process.cwd(), "prisma/dev.db"),
      path.resolve(currentDir, "../../prisma/dev.db"),
    ];
    const sourceDb = candidates.find((p) => fs.existsSync(p));
    if (sourceDb) {
      fs.copyFileSync(sourceDb, tmpDb);
    }
  }
  process.env.DATABASE_URL = `file:${tmpDb}`;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
