import { access, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const locationPath = resolve(root, 'src/data/weather-location.json');
const outputPath = resolve(root, 'public/weather.json');
const location = JSON.parse(await readFile(locationPath, 'utf8'));

const api = new URL('https://api.open-meteo.com/v1/forecast');
api.searchParams.set('latitude', String(location.latitude));
api.searchParams.set('longitude', String(location.longitude));
api.searchParams.set('current', 'temperature_2m,apparent_temperature,weather_code');
api.searchParams.set(
  'daily',
  'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
);
api.searchParams.set('timezone', location.timezone);
api.searchParams.set('forecast_days', '1');

function isUsableWeather(data) {
  return Boolean(
    data?.current &&
      typeof data.current.temperature_2m === 'number' &&
      typeof data.current.weather_code === 'number' &&
      data.daily?.temperature_2m_max?.length &&
      data.daily.temperature_2m_min?.length,
  );
}

async function fetchWeather() {
  let lastError;
  for (const timeout of [15000, 25000]) {
    try {
      const response = await fetch(api, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'yangoppai-weather-refresh/1.0',
        },
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!isUsableWeather(data)) throw new Error('missing weather fields');
      return data;
    } catch (error) {
      lastError = error;
      console.warn(`Weather fetch attempt failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw lastError;
}

try {
  const data = await fetchWeather();
  const snapshot = {
    fetchedAt: new Date().toISOString(),
    city: location.city,
    source: 'Open-Meteo',
    current: {
      time: data.current.time,
      temperature_2m: data.current.temperature_2m,
      apparent_temperature: data.current.apparent_temperature,
      weather_code: data.current.weather_code,
    },
    daily: {
      temperature_2m_max: data.daily.temperature_2m_max,
      temperature_2m_min: data.daily.temperature_2m_min,
      precipitation_probability_max: data.daily.precipitation_probability_max,
    },
  };
  const temporaryPath = `${outputPath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  await rename(temporaryPath, outputPath);
  console.log(`Weather snapshot updated: ${location.city} ${snapshot.current.time} (${snapshot.current.temperature_2m}°C)`);
} catch (error) {
  console.warn(`Weather refresh failed; keeping the existing snapshot. ${error instanceof Error ? error.message : String(error)}`);
  try {
    await access(outputPath);
  } catch {
    console.error('No existing public/weather.json to fall back to.');
    process.exitCode = 1;
  }
}
