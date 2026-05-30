import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";

import path from "path";

let databaseUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:./prisma/dev.db";

// Handle relative file: urls to be safe and consistently connect to prisma/dev.db as compiled by prisma CLI
if (databaseUrl.startsWith("file:")) {
  const cleanPath = databaseUrl.replace("file:", "");
  if (!path.isAbsolute(cleanPath)) {
    const fileName = path.basename(cleanPath);
    const absolutePath = path.resolve(process.cwd(), "prisma", fileName);
    databaseUrl = `file:${absolutePath}`;
  }
}

const authToken = process.env.TURSO_AUTH_TOKEN;

console.log(`[Database Init] Connecting to: ${databaseUrl}`);

const libsql = createClient({
  url: databaseUrl,
  authToken: authToken,
});

const adapter = new PrismaLibSQL(libsql);

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

