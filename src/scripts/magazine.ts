import butterflyAnimation from '../assets/animations/butterfly.json';
import { initWeather } from './weather';

function setText(root: ParentNode, selector: string, value: string): void {
  const element = root.querySelector<HTMLElement>(selector);
  if (element) element.textContent = value;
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
