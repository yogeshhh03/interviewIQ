import dns from "dns";
import mongoose from "mongoose";

function ensureExternalDnsForSrv() {
  const servers = dns.getServers();
  if (
    servers.length === 0 ||
    servers.every((s) => s === "127.0.0.1" || s === "::1")
  ) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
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

  ensureExternalDnsForSrv();

  if (!global.mongooseCache) {
    global.mongooseCache = { conn: null, promise: null };
  }

  if (global.mongooseCache.conn) {
    return global.mongooseCache.conn;
  }

  if (!global.mongooseCache.promise) {
    global.mongooseCache.promise = mongoose
      .connect(mongoUrl, { serverSelectionTimeoutMS: 8000 })
      .then((m) => m);
  }

  try {
    global.mongooseCache.conn = await global.mongooseCache.promise;
  } catch (err) {
    global.mongooseCache.promise = null;
    throw err;
  }

  return global.mongooseCache.conn;
}
