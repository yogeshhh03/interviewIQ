import dns from "dns";
import mongoose from "mongoose";

function isLocalOrPrivateDns(server: string): boolean {
  const clean = server.replace(/^\[|\]$/g, "");
  return (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean.startsWith("192.168.") ||
    clean.startsWith("10.") ||
    clean.startsWith("fe80:") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(clean)
  );
}

function ensureExternalDnsForSrv() {
  const servers = dns.getServers();
  if (servers.length === 0 || servers.every(isLocalOrPrivateDns)) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
}

async function connectWithDnsFallback(mongoUrl: string) {
  ensureExternalDnsForSrv();

  try {
    return await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 8000 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      mongoUrl.startsWith("mongodb+srv://") &&
      (message.includes("querySrv") || message.includes("ECONNREFUSED"))
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      return await mongoose.connect(mongoUrl, {
        serverSelectionTimeoutMS: 8000,
      });
    }
    throw err;
  }
}

/**
 * Reuse cached Mongoose connection across Next.js route invocations.
 */
export async function connectDb() {
  const mongoUrl = process.env.MONGODB_URL;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL is not configured.");
  }

  if (!global.mongooseCache) {
    global.mongooseCache = { conn: null, promise: null };
  }

  if (global.mongooseCache.conn) {
    return global.mongooseCache.conn;
  }

  if (!global.mongooseCache.promise) {
    global.mongooseCache.promise = connectWithDnsFallback(mongoUrl);
  }

  try {
    global.mongooseCache.conn = await global.mongooseCache.promise;
  } catch (err) {
    global.mongooseCache.promise = null;
    throw err;
  }

  return global.mongooseCache.conn;
}
