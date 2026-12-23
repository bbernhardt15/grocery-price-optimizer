import mongoose from "mongoose";
import { seedProductsIfEmpty } from "./seedProducts";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/grocery-list-optimizer";

/** Set only when connectDatabase fell back to mongodb-memory-server. */
let memoryServer: { getUri: () => string; stop: () => Promise<unknown> } | null = null;

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);

  const mongoUrl = process.env.MONGO_URL?.trim();
  if (mongoUrl) {
    await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 10_000,
    });
    console.log(`Connected to MongoDB at ${sanitizeUri(mongoUrl)}`);
    await seedProductsIfEmpty();
    return;
  }

  const uri = process.env.MONGODB_URI?.trim() || DEFAULT_URI;
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`Connected to MongoDB at ${sanitizeUri(uri)}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `MongoDB at ${sanitizeUri(uri)} is unavailable (${message}). Starting in-memory MongoDB so product queries still hit a database.`
    );

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    // Loaded only when MONGO_URL is unset so cloud builds never pull in
    // mongodb-memory-server's native Linux binaries.
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    console.log("Connected to in-memory MongoDB");
  }

  await seedProductsIfEmpty();
}

/** Close mongoose and stop a fallback in-memory mongod so CLI processes can exit. */
export async function closeDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

function sanitizeUri(uri: string): string {
  return uri.replace(/\/\/.*@/, "//***@");
}
