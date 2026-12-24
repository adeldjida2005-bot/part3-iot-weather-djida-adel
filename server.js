const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const Reading = require("./models/Reading");
const fetchWeather = require("./utils/fetchWeather");
const readingRoutes = require("./routes/readingRoutes");

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/WeatherDB";
const HOUR = 60 * 60 * 1000;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", readingRoutes);

async function fetchAndStore() {
  try {
    await Reading.create(await fetchWeather());
    console.log("Reading stored");
  } catch (err) {
    console.error("Collection failed:", err.message);
  }
}

async function start() {
  await mongoose.connect(MONGODB_URI);
  console.log("MongoDB connected");

  // Collect at startup if the last reading is older than one hour
  const last = await Reading.findOne().sort({ timestamp: -1 });
  if (!last || Date.now() - last.timestamp.getTime() >= HOUR) await fetchAndStore();

  setInterval(fetchAndStore, HOUR);
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
