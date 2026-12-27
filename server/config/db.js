import mongoose from "mongoose";
import env from "./env.js";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // In production a missing database is fatal — fail fast so the
    // platform restarts us instead of serving 500s. In development /
    // test we log and keep the HTTP server up so /api/health and
    // validation routes still work while the DB is being fixed.
    if (env.NODE_ENV === "production") {
      process.exit(1);
    }
    console.error(
      "Continuing without a database connection (non-production). " +
        "Set MONGO_URI to a running MongoDB instance.",
    );
    return null;
  }
};

export default connectDB;
