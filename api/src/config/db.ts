import { MongoClient } from "mongodb";
import "dotenv/config";

function resolveMongoUri(): string {
  const direct =
    process.env.DATABASE_URL?.trim() || process.env.MONGODB_URI?.trim();
  if (direct) {
    return direct;
  }

  const user = process.env.DB_USER?.trim();
  const pass = process.env.DB_PASS?.trim();
  if (user && pass) {
    return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@cluster0.kqx5dzn.mongodb.net/`;
  }

  return "mongodb://127.0.0.1:27017/railwayDB";
}

export const client = new MongoClient(resolveMongoUri());

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.error("Failed to connect to MongoDB");
    console.dir(err);
    throw err;
  }
}

export const db = client.db(process.env.DB_NAME?.trim() || "railwayDB");

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}
