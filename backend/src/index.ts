import "dotenv/config";
import express from "express"
import mongoose from "mongoose";

export const app = express();

// Don't tell clients which framework we use (X-Powered-By header)
app.disable("x-powered-by");

app.get("/api/health", (_req, res) => {
  res.status(200).json({status: "ok"});
})

const PORT = process.env.PORT ?? 3001;
const MONGODB_URI = process.env.MONGODB_URI;

async function startServer() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is missing. Add it to backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");
        
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    });
  } catch (error) {
    console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

await startServer();