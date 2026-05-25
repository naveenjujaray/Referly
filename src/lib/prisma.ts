import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";

declare global {
  var prisma: PrismaClient | undefined;
}

const databaseUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

function isValidLibsqlUrl(url: string): boolean {
  try {
    const scheme = url.split(":")[0];
    return ["libsql", "http", "https", "ws", "wss", "file"].includes(scheme.toLowerCase());
  } catch {
    return false;
  }
}

let targetUrl = "file:./prisma/dev.db";

try {
  // If we are in production/Vercel and DATABASE_URL is not set to a remote URL,
  // we cannot write to disk safely (and prisma dir might not exist).
  // Fall back to memory to prevent crash.
  if (process.env.VERCEL && !databaseUrl.includes("libsql") && !databaseUrl.includes("http")) {
    targetUrl = "file::memory:";
  } else if (isValidLibsqlUrl(databaseUrl)) {
    if (databaseUrl.startsWith("file:") && !databaseUrl.includes("prisma/") && databaseUrl.includes("dev.db")) {
      targetUrl = "file:./prisma/dev.db";
    } else {
      targetUrl = databaseUrl;
    }
  } else {
    console.warn(`DATABASE_URL "${databaseUrl}" is not a valid libSQL/Turso URL. Falling back to local file:./prisma/dev.db`);
  }
} catch (e) {
  targetUrl = "file::memory:";
}

// Construct the client
const libsqlClient = createClient({
  url: targetUrl,
  authToken: authToken,
});

const adapter = new PrismaLibSQL(libsqlClient);

export const prisma = global.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

