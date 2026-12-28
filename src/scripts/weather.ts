interface IpCandidate {
  latitude: number;
  longitude: number;
  city: string;
}

interface StoredLocation extends IpCandidate {
  source: string;
  savedAt: number;
}

interface WeatherReport {
  city: string;
  temperature: number;
  feelsLike: number;
  condition: string;
  code: string;
  high: number;
  low: number;
  precipitation: number;
  validTime: string;
  savedAt: number;
}

interface QWeatherCurrentResponse {
  temperature?: { value?: number };
  feelsLike?: { value?: number };
  condition?: { text?: string; code?: string };
  validTime?: string;
}

interface QWeatherDay {
  temperatureMax?: { value?: number };
  temperatureMin?: { value?: number };
  daytime?: { precipitation?: { probability?: number } };
  nighttime?: { precipitation?: { probability?: number } };
}

interface QWeatherDailyResponse {
  days?: QWeatherDay[];
}

interface QWeatherGeoResponse {
  code?: string;
  location?: Array<{ name?: string; adm1?: string; adm2?: string }>;
}

interface FreeIpApiResponse {
  latitude?: number | string;
  longitude?: number | string;
  cityName?: string;
  regionName?: string;
}

interface IpinfoResponse {
  city?: string;
  region?: string;
  loc?: string;
}

interface IpwhoResponse {
  success?: boolean;
  latitude?: number | string;
  longitude?: number | string;
  city?: string;
  region?: string;
}

interface IpProvider {
  name: string;
  url: string;
  pick: (payload: unknown) => IpCandidate | null;
}

const LOCATION_CACHE_KEY = 'yang-blog-weather-location-v1';
const WEATHER_CACHE_PREFIX = 'yang-blog-weather-qweather-v1';
const LOCATION_FRESH_AGE = 6 * 60 * 60 * 1000;
const LOCATION_STALE_AGE = 7 * 24 * 60 * 60 * 1000;
const WEATHER_FRESH_AGE = 20 * 60 * 1000;
const WEATHER_STALE_AGE = 6 * 60 * 60 * 1000;
const GEO_TIMEOUT = 7000;
const QWEATHER_TIMEOUTS = [25000, 15000] as const;
const QWEATHER_RETRY_DELAY = 300;

const QWEATHER_HOST = String(import.meta.env.PUBLIC_QWEATHER_API_HOST ?? '')
  .trim()
  .replace(/^https?:\/\//i, '')
  .replace(/\/+$/, '');
const QWEATHER_KEY = String(import.meta.env.PUBLIC_QWEATHER_API_KEY ?? '').trim();

function setText(root: ParentNode, selector: string, value: string): void {
  const element = root.querySelector<HTMLElement>(selector);
  if (element) element.textContent = value;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function makePoint(latitudeValue: unknown, longitudeValue: unknown, cityValue: unknown): IpCandidate | null {
  const latitude = Number(latitudeValue);
  const longitude = Number(longitudeValue);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (Math.abs(latitude) < 0.0001 && Math.abs(longitude) < 0.0001)
  ) {
    return null;
  }
  const city = typeof cityValue === 'string' ? cityValue.trim() : '';
  return { latitude, longitude, city };
}

const IP_PROVIDERS: readonly IpProvider[] = [
  {
    name: 'freeipapi.com',
    url: 'https://free.freeipapi.com/api/v1/json',
    pick: (payload) => {
      const data = payload as FreeIpApiResponse;
      return makePoint(data.latitude, data.longitude, data.cityName || data.regionName);
    },
  },
  {
    name: 'ipinfo.io',
    url: 'https://ipinfo.io/json',
    pick: (payload) => {
      const data = payload as IpinfoResponse;
      const [latitude, longitude] = (data.loc ?? '').split(',').map((part) => Number(part));
      return makePoint(latitude, longitude, data.city || data.region);
    },
  },
  {
    name: 'ipwho.is',
    url: 'https://ipwho.is/',
    pick: (payload) => {
      const data = payload as IpwhoResponse;
      if (data.success === false) return null;
      return makePoint(data.latitude, data.longitude, data.city || data.region);
    },
  },
];

async function fetchJson<T>(url: URL | string, init: RequestInit, timeout: number): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function locateWithProvider(provider: IpProvider): Promise<Omit<StoredLocation, 'savedAt'>> {
  const payload = await fetchJson<unknown>(
    provider.url,
    { headers: { Accept: 'application/json' }, cache: 'no-store' },
    GEO_TIMEOUT,
  );
  const candidate = provider.pick(payload);
  if (!candidate) throw new Error('IP geolocation returned no coordinates');
  return { ...candidate, source: provider.name };
}

async function locateVisitor(): Promise<Omit<StoredLocation, 'savedAt'> | null> {
  const raced = await Promise.any(IP_PROVIDERS.slice(0, 2).map(locateWithProvider)).catch(() => null);
  if (raced) return raced;
  const fallback = IP_PROVIDERS[2];
  if (!fallback) return null;
  return locateWithProvider(fallback).catch(() => null);
}

function isValidStoredLocation(value: unknown): value is StoredLocation {
  const location = value as Partial<StoredLocation> | null;
  return Boolean(
    location &&
      typeof location.city === 'string' &&
      makePoint(location.latitude, location.longitude, location.city) &&
      typeof location.source === 'string' &&
      typeof location.savedAt === 'number' &&
      Number.isFinite(location.savedAt),
  );
}

function readStoredLocation(maxAge: number = LOCATION_STALE_AGE): StoredLocation | null {
  try {
    const raw = window.localStorage.getItem(LOCATION_CACHE_KEY);
    if (!raw) return null;
    const location = JSON.parse(raw) as unknown;
    if (!isValidStoredLocation(location)) return null;
    const age = Date.now() - location.savedAt;
    if (age < 0 || age > maxAge) return null;
    return location;
  } catch {
    return null;
  }
}

function writeStoredLocation(location: StoredLocation): void {
  try {
    window.localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(location));
  } catch {
    // Storage can be unavailable in private browsing; weather still renders for this visit.
  }
}

function weatherCacheKey(latitude: number, longitude: number): string {
  return `${WEATHER_CACHE_PREFIX}:${latitude.toFixed(2)}:${longitude.toFixed(2)}`;
}

function isValidWeatherReport(value: unknown): value is WeatherReport {
  const report = value as Partial<WeatherReport> | null;
  return Boolean(
    report &&
      typeof report.city === 'string' &&
      typeof report.condition === 'string' &&
      typeof report.code === 'string' &&
      typeof report.validTime === 'string' &&
      typeof report.savedAt === 'number' &&
      Number.isFinite(report.savedAt) &&
      Number.isFinite(report.temperature) &&
      Number.isFinite(report.feelsLike) &&
      Number.isFinite(report.high) &&
      Number.isFinite(report.low) &&
      Number.isFinite(report.precipitation),
  );
}

function readWeatherReport(location: StoredLocation): WeatherReport | null {
  try {
    const raw = window.localStorage.getItem(weatherCacheKey(location.latitude, location.longitude));
    if (!raw) return null;
    const report = JSON.parse(raw) as unknown;
    if (!isValidWeatherReport(report)) return null;
    const age = Date.now() - report.savedAt;
    if (age < 0 || age > WEATHER_STALE_AGE) return null;
    return report;
  } catch {
    return null;
  }
}

function writeWeatherReport(location: StoredLocation, report: WeatherReport): void {
  try {
    window.localStorage.setItem(
      weatherCacheKey(location.latitude, location.longitude),
      JSON.stringify(report),
    );
  } catch {
    // Storage can be unavailable in private browsing; the in-memory update still works.
  }
}

function weatherTip(options: {
  text: string;
  high: number;
  low: number;
  precipitation: number;
}): string {
  const { text, high, low, precipitation } = options;
  if (text.includes('雷')) return '可能有雷雨，别在空旷处久留。';
  if (text.includes('雪') || text.includes('冰雹')) return '有降雪或冰雹，出门注意保暖和防滑。';
  if (text.includes('雨') || precipitation >= 50) return '可能有雨，出门把伞放进包里。';
  if (high >= 32) return '日头很足，记得多喝水，也把脚步放慢一点。';
  if (low <= 10) return '早晚有点凉，给自己加一件薄外套。';
  if (text.includes('晴')) return '光线很好，记得抬头看看今天的天空。';
  if (text.includes('云') || text.includes('阴') || text.includes('雾') || text.includes('霾')) {
    return '天空有些朦胧，适合慢一点走。';
  }
  return '天气平稳，按自己的节奏出发。';
}

function renderWeather(card: HTMLElement, report: WeatherReport): void {
  setText(card, '[data-weather-city]', report.city);
  setText(card, '[data-weather-temp]', String(report.temperature));
  setText(card, '[data-weather-condition]', report.condition);
  setText(card, '[data-weather-sub]', `体感 ${report.feelsLike}° · 最高 ${report.high}° / 最低 ${report.low}°`);
  setText(
    card,
    '[data-weather-tip]',
    weatherTip({
      text: report.condition,
      high: report.high,
      low: report.low,
      precipitation: report.precipitation,
    }),
  );
  const time = report.validTime.length >= 16 ? report.validTime.slice(11, 16) : '--:--';
  setText(card, '[data-weather-time]', `本地 ${time} 更新`);
  card.dataset.weatherState = 'ready';
  card.setAttribute('aria-busy', 'false');
}

function showWeatherError(card: HTMLElement, city?: string): void {
  setText(card, '[data-weather-city]', city?.trim() || '当前位置');
  setText(card, '[data-weather-condition]', '天色暂时看不清');
  setText(card, '[data-weather-sub]', '出门前记得再看一眼窗外');
  setText(card, '[data-weather-tip]', '天气数据打了个盹，稍后刷新试试。');
  setText(card, '[data-weather-time]', '未连接');
  card.dataset.weatherState = 'unavailable';
  card.setAttribute('aria-busy', 'false');
}

function qweatherUrl(path: string, params: Record<string, string> = {}): URL {
  if (!QWEATHER_HOST) throw new Error('QWeather API host is missing');
  const url = new URL(`https://${QWEATHER_HOST}${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url;
}

async function fetchQWeatherJson<T>(url: URL): Promise<T> {
  if (!QWEATHER_KEY) throw new Error('QWeather API key is missing');
  let lastError: unknown;
  for (let attempt = 0; attempt < QWEATHER_TIMEOUTS.length; attempt += 1) {
    try {
      return await fetchJson<T>(
        url,
        {
          headers: { Accept: 'application/json', 'X-QW-Api-Key': QWEATHER_KEY },
          cache: 'no-store',
        },
        QWEATHER_TIMEOUTS[attempt],
      );
    } catch (error) {
      lastError = error;
      if (attempt < QWEATHER_TIMEOUTS.length - 1) await sleep(QWEATHER_RETRY_DELAY);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('QWeather request failed');
}

function qweatherCity(location: StoredLocation, geo: QWeatherGeoResponse | null): string {
  if (String(geo?.code) === '200') {
    const place = geo?.location?.[0];
    const name = place?.adm2?.trim() || place?.name?.trim();
    if (name) return name;
  }
  return location.city || '当前位置';
}

async function fetchWeatherReport(location: StoredLocation): Promise<WeatherReport> {
  const latitude = location.latitude.toFixed(2);
  const longitude = location.longitude.toFixed(2);
  const currentUrl = qweatherUrl(`/weather/v1/current/${latitude}/${longitude}`, {
    localTime: 'true',
    lang: 'zh',
  });
  const dailyUrl = qweatherUrl(`/weather/v1/daily/${latitude}/${longitude}`, {
    days: '1',
    localTime: 'true',
    lang: 'zh',
  });
  const geoUrl = qweatherUrl('/geo/v2/city/lookup', {
    location: `${longitude},${latitude}`,
    lang: 'zh',
  });

  const geoPromise = fetchQWeatherJson<QWeatherGeoResponse>(geoUrl).catch(() => null);
  const [current, daily, geo] = await Promise.all([
    fetchQWeatherJson<QWeatherCurrentResponse>(currentUrl),
    fetchQWeatherJson<QWeatherDailyResponse>(dailyUrl),
    geoPromise,
  ]);

  const day = daily.days?.[0];
  const temperature = Number(current.temperature?.value);
  const high = Number(day?.temperatureMax?.value);
  const low = Number(day?.temperatureMin?.value);
  if (
    !Number.isFinite(temperature) ||
    !Number.isFinite(high) ||
    !Number.isFinite(low)
  ) {
    throw new Error('QWeather response is missing temperature data');
  }

  const precipitation = Math.max(
    Number(day?.daytime?.precipitation?.probability ?? 0),
    Number(day?.nighttime?.precipitation?.probability ?? 0),
  );
  const condition = current.condition?.text?.trim() || '天气';

  return {
    city: qweatherCity(location, geo),
    temperature: Math.round(temperature),
    feelsLike: Math.round(Number(current.feelsLike?.value ?? temperature)),
    condition,
    code: String(current.condition?.code ?? ''),
    high: Math.round(high),
    low: Math.round(low),
    precipitation: Number.isFinite(precipitation) ? precipitation : 0,
    validTime: current.validTime ?? new Date().toISOString(),
    savedAt: Date.now(),
  };
}

async function loadWeather(card: HTMLElement): Promise<void> {
  const now = Date.now();
  const stored = readStoredLocation();
  let location = stored && now - stored.savedAt <= LOCATION_FRESH_AGE ? stored : null;

  if (!location) {
    const fresh = await locateVisitor();
    if (fresh) {
      location = { ...fresh, savedAt: Date.now() };
      writeStoredLocation(location);
      setText(card, '[data-weather-city]', location.city || '定位中…');
    } else if (stored) {
      location = stored;
    } else {
      showWeatherError(card);
      return;
    }
  }

  const cached = readWeatherReport(location);
  if (cached) renderWeather(card, cached);
  if (cached && Date.now() - cached.savedAt <= WEATHER_FRESH_AGE) return;

  if (!cached && location.city) setText(card, '[data-weather-city]', location.city);

  try {
    const report = await fetchWeatherReport(location);
    writeWeatherReport(location, report);
    if (report.city && report.city !== location.city) {
      location = { ...location, city: report.city };
      writeStoredLocation(location);
    }
    renderWeather(card, report);
  } catch {
    if (!cached) showWeatherError(card, location.city);
  }
}

export function initWeather(): void {
  document.querySelectorAll<HTMLElement>('[data-weather]').forEach((card) => {
    if (card.dataset.weatherBound === 'true') return;
    card.dataset.weatherBound = 'true';
    void loadWeather(card);
  });
}
