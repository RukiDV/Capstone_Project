import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

// A real MongoDB that lives only in memory. Tests use it instead of the
// Atlas database, so they never touch real data and need no .env file.
let server: MongoMemoryServer | null = null;

export async function connectTestDb(): Promise<void> {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
}

// Empties all collections, so one test never sees the data of another.
// The indexes (like the unique date) stay.
export async function clearTestDb(): Promise<void> {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.disconnect();
  await server?.stop();
  server = null;
}
