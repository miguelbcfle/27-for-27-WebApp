import {
  INITIAL_PREVIEW_PLAYBACK_STATE,
  PreviewPlaybackState,
} from '../../domain/model/beatlesModels';

const MAX_PREVIEW_DURATION_MS = 25_000;
const FADE_OUT_WINDOW_MS = 4_000;
const TICK_INTERVAL_MS = 100;

type Listener = (state: PreviewPlaybackState) => void;

/**
 * 25-second HTML5 Audio preview player with smooth 4-second quadratic fade-out
 * and quick fade on stop/toggle.
 */
export class PreviewAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private tickIntervalId: number | null = null;
  private quickFadeIntervalId: number | null = null;
  private state: PreviewPlaybackState = INITIAL_PREVIEW_PLAYBACK_STATE;
  private readonly listeners = new Set<Listener>();
  private generation = 0;

  getState(): PreviewPlaybackState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(next: PreviewPlaybackState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  togglePreview(songId: string, previewUrl: string | null | undefined): void {
    if (this.state.playingSongId === songId && (this.state.isPlaying || this.state.isBuffering)) {
      this.stop(true);
      return;
    }

    if (!previewUrl) {
      this.stop(false);
      this.setState({
        ...INITIAL_PREVIEW_PLAYBACK_STATE,
        errorMessage: 'Preview unavailable for this edition — tap Play Full Song in YouTube Music.',
      });
      return;
    }

    this.startPreview(songId, previewUrl);
  }

  private startPreview(songId: string, previewUrl: string): void {
    this.teardownImmediate();
    const myGen = ++this.generation;

    this.setState({
      playingSongId: songId,
      isBuffering: true,
      isPlaying: false,
      elapsedMs: 0,
      durationMs: MAX_PREVIEW_DURATION_MS,
      isFadingOut: false,
      errorMessage: null,
    });

    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audio.src = previewUrl;
    audio.volume = 1;
    this.audio = audio;

    audio.addEventListener('error', () => {
      if (this.generation !== myGen) return;
      this.teardownImmediate();
      this.setState({
        ...INITIAL_PREVIEW_PLAYBACK_STATE,
        errorMessage: 'Could not stream audio preview. Check connection or play on YouTube Music.',
      });
    });

    audio.addEventListener('ended', () => {
      if (this.generation !== myGen) return;
      this.teardownImmediate();
      this.setState(INITIAL_PREVIEW_PLAYBACK_STATE);
    });

    const beginTracking = () => {
      if (this.generation !== myGen || !this.audio) return;
      const trackDurMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.round(audio.duration * 1000)
          : MAX_PREVIEW_DURATION_MS;
      const targetDuration = Math.min(trackDurMs, MAX_PREVIEW_DURATION_MS);

      this.setState({
        playingSongId: songId,
        isBuffering: false,
        isPlaying: true,
        elapsedMs: 0,
        durationMs: targetDuration,
        isFadingOut: false,
        errorMessage: null,
      });

      this.tickIntervalId = window.setInterval(() => {
        if (this.generation !== myGen || !this.audio) {
          this.clearTick();
          return;
        }
        const elapsedMs = Math.round(this.audio.currentTime * 1000);
        const remainingMs = targetDuration - elapsedMs;

        if (remainingMs <= 0) {
          this.teardownImmediate();
          this.setState(INITIAL_PREVIEW_PLAYBACK_STATE);
          return;
        }

        const isFading = remainingMs <= FADE_OUT_WINDOW_MS;
        if (isFading) {
          const linear = Math.max(0, Math.min(1, remainingMs / FADE_OUT_WINDOW_MS));
          this.audio.volume = linear * linear;
        } else {
          this.audio.volume = 1;
        }

        this.setState({
          playingSongId: songId,
          isBuffering: false,
          isPlaying: true,
          elapsedMs: Math.min(elapsedMs, targetDuration),
          durationMs: targetDuration,
          isFadingOut: isFading,
          errorMessage: null,
        });
      }, TICK_INTERVAL_MS);
    };

    audio
      .play()
      .then(() => {
        if (this.generation !== myGen) return;
        beginTracking();
      })
      .catch(() => {
        if (this.generation !== myGen) return;
        this.teardownImmediate();
        this.setState({
          ...INITIAL_PREVIEW_PLAYBACK_STATE,
          errorMessage: 'Tap play again to start the 25-second audio preview.',
        });
      });
  }

  stop(withQuickFade = true): void {
    this.clearTick();
    this.clearQuickFade();
    const activeAudio = this.audio;
    this.generation += 1;

    if (!activeAudio) {
      this.setState(INITIAL_PREVIEW_PLAYBACK_STATE);
      return;
    }

    if (!withQuickFade || activeAudio.paused) {
      this.teardownAudio(activeAudio);
      this.audio = null;
      this.setState(INITIAL_PREVIEW_PLAYBACK_STATE);
      return;
    }

    this.audio = null;
    this.setState(INITIAL_PREVIEW_PLAYBACK_STATE);
    const startVol = activeAudio.volume;
    let step = 0;
    const totalSteps = 6;
    this.quickFadeIntervalId = window.setInterval(() => {
      step += 1;
      const ratio = Math.max(0, 1 - step / totalSteps);
      activeAudio.volume = startVol * ratio * ratio;
      if (step >= totalSteps) {
        this.clearQuickFade();
        this.teardownAudio(activeAudio);
      }
    }, 35);
  }

  release(): void {
    this.stop(false);
    this.listeners.clear();
  }

  private clearTick(): void {
    if (this.tickIntervalId !== null) {
      window.clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
  }

  private clearQuickFade(): void {
    if (this.quickFadeIntervalId !== null) {
      window.clearInterval(this.quickFadeIntervalId);
      this.quickFadeIntervalId = null;
    }
  }

  private teardownAudio(audio: HTMLAudioElement): void {
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // Ignore audio teardown errors
    }
  }

  private teardownImmediate(): void {
    this.clearTick();
    this.clearQuickFade();
    if (this.audio) {
      this.teardownAudio(this.audio);
      this.audio = null;
    }
  }
}

export const previewAudioPlayer = new PreviewAudioPlayer();
