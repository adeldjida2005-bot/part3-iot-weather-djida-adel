const axios = require("axios");

const LAT = 36.75; // Algiers
const LON = 3.06;

async function fromOpenMeteo() {
  const { data } = await axios.get("https://api.open-meteo.com/v1/forecast", {
    params: { latitude: LAT, longitude: LON, current: "temperature_2m,relative_humidity_2m" },
    timeout: 8000,
  });
  return { temperature: data.current.temperature_2m, humidity: data.current.relative_humidity_2m };
}

// Backup source, used if Open-Meteo refuses the request (e.g. rate limit on a shared host)
async function fromMetNorway() {
  const { data } = await axios.get("https://api.met.no/weatherapi/locationforecast/2.0/compact", {
    params: { lat: LAT, lon: LON },
    headers: { "User-Agent": "part3-iot-weather/1.0 (student project)" },
    timeout: 8000,
  });
  const d = data.properties.timeseries[0].data.instant.details;
  return { temperature: d.air_temperature, humidity: d.relative_humidity };
}

async function fetchWeather() {
  let values;
  try {
    values = await fromOpenMeteo();
  } catch (err) {
    console.warn("Open-Meteo failed:", err.message);
    values = await fromMetNorway();
  }
  return { ...values, timestamp: new Date() };
}

module.exports = fetchWeather;
