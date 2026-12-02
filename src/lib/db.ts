import mongoose from "mongoose";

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
