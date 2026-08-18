import { createApp } from "./app";
import { config } from "./config";
import { connectToDatabase } from "@/lib/db/mongodb";

async function startServer() {
  const app = createApp();

  app.listen(config.port, "0.0.0.0", () => {
    console.log(
      `CodeSync Express Backend running on http://localhost:${config.port}`
    );
    console.log(`Environment: ${config.nodeEnv}`);
  });

  // Connect to MongoDB Atlas in background
  connectToDatabase()
    .then(() => {
      console.log("MongoDB Atlas connection established successfully.");
    })
    .catch((err) => {
      console.warn(
        "MongoDB Atlas connection pending/failed on startup. Will reconnect on API invocation:",
        err.message || err
      );
    });
}

startServer();
