import butterflyAnimation from '../assets/animations/butterfly.json';

const weatherLabels: Record<number, string> = {
  0: '晴',
  1: '大致晴朗',
  2: '局部多云',
  3: '阴天',
  45: '有雾',
  48: '雾凇',
  51: '小毛毛雨',
  53: '毛毛雨',
  55: '密密毛毛雨',
  56: '冻毛毛雨',
  57: '冻毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  66: '冻雨',
  67: '冻雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  77: '雪粒',
  80: '小阵雨',
  81: '阵雨',
  82: '强阵雨',
  85: '小阵雪',
  86: '强阵雪',
  95: '雷暴',
  96: '雷暴夹冰雹',
  99: '强雷暴夹冰雹',
};

interface WeatherData {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
  };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
}

interface WeatherCache {
  savedAt: number;
  data: WeatherData;
}

const WEATHER_CACHE_PREFIX = 'yang-blog-weather-v1';
const WEATHER_CACHE_MAX_AGE = 6 * 60 * 60 * 1000;
const WEATHER_ATTEMPT_TIMEOUTS = [6000, 8000] as const;
const WEATHER_RETRY_DELAY = 500;

function setText(root: ParentNode, selector: string, value: string): void {
  const element = root.querySelector<HTMLElement>(selector);
  if (element) element.textContent = value;
}

function describeWeather(code: number | undefined): string {
  return weatherLabels[code ?? 0] ?? '天气多变';
}

function weatherTip(options: {
  code: number;
  high: number;
  low: number;
  precipitation: number;
}): string {
  const { code, high, low, precipitation } = options;

  if ([95, 96, 99].includes(code)) return '可能有雷雨，别在空旷处久留。';
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    precipitation >= 50
  ) {
    return '可能有雨，出门把伞放进包里。';
  }
  if (high >= 32) return '日头很足，记得多喝水，也把脚步放慢一点。';
  if (low <= 10) return '早晚有点凉，给自己加一件薄外套。';
  if (code === 0 || code === 1) return '光线很好，记得抬头看看今天的天空。';
  if (code === 2 || code === 3) return '云在散步，适合听首歌，慢慢过。';
  return '天气平稳，按自己的节奏出发。';
}

function isUsableWeather(data: WeatherData | null | undefined): data is WeatherData {
  return Boolean(
    data?.current &&
      typeof data.current.temperature_2m === 'number' &&
      typeof data.current.weather_code === 'number' &&
      data.daily?.temperature_2m_max?.length &&
      data.daily.temperature_2m_min?.length,
  );
}

function weatherCacheKey(card: HTMLElement): string {
  return `${WEATHER_CACHE_PREFIX}:${card.dataset.city ?? 'default'}`;
}

function readWeatherCache(key: string): WeatherCache | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const cached = JSON.parse(raw) as Partial<WeatherCache>;
    if (typeof cached.savedAt !== 'number' || !isUsableWeather(cached.data)) return null;
    const age = Date.now() - cached.savedAt;
    if (age < 0 || age > WEATHER_CACHE_MAX_AGE) return null;
    return cached as WeatherCache;
  } catch {
    return null;
  }
}

function writeWeatherCache(key: string, data: WeatherData): void {
  try {
    window.localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data } satisfies WeatherCache));
  } catch {
    // Storage can be unavailable in private browsing; the in-memory update still works.
  }
}

function renderWeather(card: HTMLElement, data: WeatherData): void {
  const current = data.current;
  const daily = data.daily;
  if (!current || !daily) return;

  const high = Math.round((daily.temperature_2m_max ?? [0])[0]);
  const low = Math.round((daily.temperature_2m_min ?? [0])[0]);
  const feelsLike = Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0);
  const precipitation = daily.precipitation_probability_max?.[0] ?? 0;

  setText(card, '[data-weather-temp]', String(Math.round(current.temperature_2m ?? 0)));
  setText(card, '[data-weather-condition]', describeWeather(current.weather_code));
  setText(card, '[data-weather-sub]', `体感 ${feelsLike}° · 最高 ${high}° / 最低 ${low}°`);
  setText(
    card,
    '[data-weather-tip]',
    weatherTip({
      code: current.weather_code ?? 0,
      high,
      low,
      precipitation,
    }),
  );
  setText(
    card,
    '[data-weather-time]',
    current.time ? `本地 ${current.time.slice(11, 16)} 更新` : '刚刚更新',
  );
  card.dataset.weatherState = 'ready';
  card.setAttribute('aria-busy', 'false');
}

async function requestWeather(api: URL, timeout: number): Promise<WeatherData> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(api, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);
    const data = (await response.json()) as WeatherData;
    if (!isUsableWeather(data)) throw new Error('Weather response is missing fields');
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

async function loadWeather(card: HTMLElement): Promise<void> {
  if (!card.dataset.city) return;
  const cacheKey = weatherCacheKey(card);
  const cached = readWeatherCache(cacheKey);

  const snapshotUrl = new URL('/weather.json', window.location.origin);
  snapshotUrl.searchParams.set('ts', String(Date.now()));

  if (cached) renderWeather(card, cached.data);

  for (let attempt = 0; attempt < WEATHER_ATTEMPT_TIMEOUTS.length; attempt += 1) {
    try {
      const data = await requestWeather(snapshotUrl, WEATHER_ATTEMPT_TIMEOUTS[attempt]);
      writeWeatherCache(cacheKey, data);
      renderWeather(card, data);
      return;
    } catch {
      if (attempt < WEATHER_ATTEMPT_TIMEOUTS.length - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, WEATHER_RETRY_DELAY));
      }
    }
  }

  // Keep showing the last successful reading when the network is slow.
  if (!cached) {
    setText(card, '[data-weather-condition]', '天色暂时看不清');
    setText(card, '[data-weather-sub]', '出门前记得再看一眼窗外');
    setText(card, '[data-weather-tip]', '天气数据打了个盹，稍后刷新试试。');
    setText(card, '[data-weather-time]', '未连接');
    card.dataset.weatherState = 'unavailable';
    card.setAttribute('aria-busy', 'false');
  }
}

function initWeather(): void {
  document.querySelectorAll<HTMLElement>('[data-weather]').forEach((card) => {
    if (card.dataset.weatherBound === 'true') return;
    card.dataset.weatherBound = 'true';
    void loadWeather(card);
  });
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function initMusic(): void {
  document.querySelectorAll<HTMLElement>('[data-music-player]').forEach((root) => {
    if (root.dataset.musicBound === 'true') return;
    root.dataset.musicBound = 'true';

    const audio = root.querySelector<HTMLAudioElement>('[data-music-audio]');
    const toggle = root.querySelector<HTMLButtonElement>('[data-music-toggle]');
    const progress = root.querySelector<HTMLInputElement>('[data-music-progress]');
    const status = root.querySelector<HTMLElement>('[data-music-status]');
    if (!audio || !toggle || !progress) return;

    let statusTimer = 0;

    const setPlaying = (playing: boolean): void => {
      root.dataset.musicState = playing ? 'playing' : 'paused';
      toggle.setAttribute('aria-pressed', String(playing));
      toggle.setAttribute('aria-label', playing ? '暂停《Ice Cream》' : '播放《Ice Cream》');
    };

    const showStatus = (message: string, persistent = false): void => {
      if (!status) return;
      window.clearTimeout(statusTimer);
      status.textContent = message;
      status.hidden = false;
      if (!persistent) {
        statusTimer = window.setTimeout(() => {
          if (status && root.dataset.musicState === 'playing') status.hidden = true;
        }, 2400);
      }
    };

    const hideStatus = (): void => {
      if (!status) return;
      window.clearTimeout(statusTimer);
      status.hidden = true;
    };

    const paintProgress = (): void => {
      const duration = audio.duration;
      const currentTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      if (Number.isFinite(duration) && duration > 0) {
        progress.value = String((currentTime / duration) * 100);
        progress.setAttribute(
          'aria-valuetext',
          `${formatClock(currentTime)} / ${formatClock(duration)}`,
        );
      }
      setText(root, '[data-music-current]', formatClock(currentTime));
    };

    audio.addEventListener('loadedmetadata', () => {
      progress.disabled = false;
      setText(root, '[data-music-duration]', formatClock(audio.duration));
      progress.setAttribute('aria-valuetext', `0:00 / ${formatClock(audio.duration)}`);
    });

    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('playing', () => {
      setPlaying(true);
      hideStatus();
    });
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('waiting', () => {
      root.dataset.musicState = 'loading';
      showStatus('正在载入音乐…', true);
    });
    audio.addEventListener('timeupdate', paintProgress);
    audio.addEventListener('durationchange', () => {
      if (Number.isFinite(audio.duration)) {
        progress.disabled = false;
        setText(root, '[data-music-duration]', formatClock(audio.duration));
      }
    });
    audio.addEventListener('ended', () => {
      setPlaying(false);
      progress.value = '0';
      setText(root, '[data-music-current]', '0:00');
      hideStatus();
    });
    audio.addEventListener('error', () => {
      setPlaying(false);
      root.dataset.musicState = 'error';
      showStatus('音乐暂时放不出来，稍后再试试。', true);
    });

    toggle.addEventListener('click', async () => {
      if (audio.paused) {
        root.dataset.musicState = 'loading';
        showStatus('正在载入音乐…', true);
        try {
          await audio.play();
        } catch {
          setPlaying(false);
          root.dataset.musicState = 'error';
          showStatus('音乐暂时放不出来，稍后再试试。', true);
        }
      } else {
        audio.pause();
      }
    });

    progress.addEventListener('input', () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const nextTime = (Number(progress.value) / 100) * audio.duration;
      audio.currentTime = nextTime;
      setText(root, '[data-music-current]', formatClock(nextTime));
      progress.setAttribute(
        'aria-valuetext',
        `${formatClock(nextTime)} / ${formatClock(audio.duration)}`,
      );
    });

    setPlaying(false);
  });
}

type LottieModule = typeof import('lottie-web/build/player/lottie_light.min.js');
let lottieLoader: Promise<LottieModule['default']> | null = null;
let lottieObserver: IntersectionObserver | null = null;
const runningLotties: Array<{ destroy(): void }> = [];

async function loadLottiePlayer(): Promise<LottieModule['default']> {
  if (!lottieLoader) {
    lottieLoader = import('lottie-web/build/player/lottie_light.min.js').then(
      (module) => module.default,
    );
  }
  return lottieLoader;
}

async function mountLottie(node: HTMLElement): Promise<void> {
  if (node.dataset.lottieState) return;
  node.dataset.lottieState = 'loading';

  try {
    const lottie = await loadLottiePlayer();
    const animation = lottie.loadAnimation({
      container: node,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: butterflyAnimation,
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
    });
    animation.setSpeed(0.78);
    animation.addEventListener('DOMLoaded', () => {
      node.dataset.lottieState = 'ready';
    });
    runningLotties.push(animation);
  } catch {
    node.hidden = true;
  }
}

function initLotties(): void {
  lottieObserver?.disconnect();
  lottieObserver = null;

  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-lottie]')).filter(
    (node) => !node.dataset.lottieState,
  );
  if (nodes.length === 0) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((node) => {
      node.hidden = true;
    });
    return;
  }

  if (!('IntersectionObserver' in window)) {
    void Promise.all(nodes.map((node) => mountLottie(node)));
    return;
  }

  lottieObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        lottieObserver?.unobserve(entry.target);
        void mountLottie(entry.target as HTMLElement);
      }
    },
    { rootMargin: '160px 0px' },
  );
  nodes.forEach((node) => lottieObserver?.observe(node));
}

function initPage(): void {
  initWeather();
  initMusic();
  initLotties();
}

document.addEventListener('astro:before-swap', () => {
  document.querySelectorAll<HTMLAudioElement>('audio').forEach((audio) => audio.pause());
  lottieObserver?.disconnect();
  lottieObserver = null;
  runningLotties.splice(0).forEach((animation) => {
    try {
      animation.destroy();
    } catch {
      // The element can already be disconnected by the router.
    }
  });
});

document.addEventListener('astro:page-load', initPage);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPage, { once: true });
} else {
  initPage();
}
