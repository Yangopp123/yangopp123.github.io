declare module 'lottie-web/build/player/lottie_light.min.js' {
  interface LottieAnimation {
    destroy(): void;
    setSpeed(speed: number): void;
    pause(): void;
    play(): void;
    addEventListener(event: string, callback: () => void): void;
  }

  interface LottiePlayer {
    loadAnimation(options: {
      container: Element;
      renderer: 'svg' | 'canvas' | 'html';
      loop: boolean;
      autoplay: boolean;
      animationData: unknown;
      rendererSettings?: Record<string, unknown>;
    }): LottieAnimation;
  }

  const lottie: LottiePlayer;
  export default lottie;
}
