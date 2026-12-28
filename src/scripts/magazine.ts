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

async function loadWeather(card: HTMLElement): Promise<void> {
  const latitude = card.dataset.lat;
  const longitude = card.dataset.lon;
  const timezone = card.dataset.timezone ?? 'Asia/Shanghai';
  if (!latitude || !longitude) return;

  const api = new URL('https://api.open-meteo.com/v1/forecast');
  api.searchParams.set('latitude', latitude);
  api.searchParams.set('longitude', longitude);
  api.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,weather_code',
  );
  api.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
  );
  api.searchParams.set('timezone', timezone);
  api.searchParams.set('forecast_days', '1');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(api, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);

    const data = (await response.json()) as WeatherData;
    const current = data.current;
    const daily = data.daily;
    if (
      typeof current?.temperature_2m !== 'number' ||
      typeof current.weather_code !== 'number' ||
      !daily?.temperature_2m_max?.length ||
      !daily.temperature_2m_min?.length
    ) {
      throw new Error('Weather response is missing fields');
    }

    const high = Math.round(daily.temperature_2m_max[0]);
    const low = Math.round(daily.temperature_2m_min[0]);
    const feelsLike = Math.round(current.apparent_temperature ?? current.temperature_2m);
    const precipitation = daily.precipitation_probability_max?.[0] ?? 0;

    setText(card, '[data-weather-temp]', String(Math.round(current.temperature_2m)));
    setText(card, '[data-weather-condition]', describeWeather(current.weather_code));
    setText(card, '[data-weather-sub]', `体感 ${feelsLike}° · 最高 ${high}° / 最低 ${low}°`);
    setText(
      card,
      '[data-weather-tip]',
      weatherTip({
        code: current.weather_code,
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
  } catch {
    setText(card, '[data-weather-condition]', '天色暂时看不清');
    setText(card, '[data-weather-sub]', '出门前记得再看一眼窗外');
    setText(card, '[data-weather-tip]', '天气数据打了个盹，稍后刷新试试。');
    setText(card, '[data-weather-time]', '未连接');
    card.dataset.weatherState = 'unavailable';
  } finally {
    window.clearTimeout(timer);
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
