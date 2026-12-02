import {
  computeIntroPlaybackWindow,
  IntroAudioCueSpec,
  introAudioResolver,
  ResolvedIntroPlaybackWindow,
} from './eraIntroAudioCatalog';

export interface IntroPlaybackState {
  isWaitingForStart: boolean;
  isPreparing: boolean;
  isPlaying: boolean;
  isFadingOut: boolean;
  isSilentFallback: boolean;
  autoplayBlocked: boolean;
  elapsedMs: number;
  durationMs: number;
  hasCompleted: boolean;
}

export const INITIAL_INTRO_PLAYBACK_STATE: IntroPlaybackState = {
  isWaitingForStart: false,
  isPreparing: true,
  isPlaying: false,
  isFadingOut: false,
  isSilentFallback: false,
  autoplayBlocked: false,
  elapsedMs: 0,
  durationMs: 5_000,
  hasCompleted: false,
};

export function getIntroProgressFraction(state: IntroPlaybackState): number {
  if (state.durationMs <= 0) return 0;
  return Math.max(0, Math.min(1, state.elapsedMs / state.durationMs));
}

export function getIntroRemainingSeconds(state: IntroPlaybackState): number {
  const remainingMs = Math.max(0, state.durationMs - state.elapsedMs);
  return Math.ceil(remainingMs / 1000);
}

type Listener = (state: IntroPlaybackState) => void;

/**
 * Timed intro audio player for the Launch Screen ("Start" -> 5s "1, 2, 3, 4!")
 * and Phases 1–5 Era Intro Curtains. Guarantees instant, zero-overlap audio stop
 * on Skip or unmount.
 */
export class TimedIntroAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private tickIntervalId: number | null = null;
  private stallTimeoutId: number | null = null;
  private currentCue: IntroAudioCueSpec | null = null;
  private currentWindow: ResolvedIntroPlaybackWindow | null = null;
  private onCompleteCb: (() => void) | null = null;
  private completedFired = false;
  private generation = 0;
  private state: IntroPlaybackState = INITIAL_INTRO_PLAYBACK_STATE;
  private readonly listeners = new Set<Listener>();

  getState(): IntroPlaybackState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(next: IntroPlaybackState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  /**
   * Preloads a local or remote intro cue and waits for an explicit user tap ("Start")
   * before starting playback so browser autoplay never blocks the first audio.
   */
  prepareCueForUserStart(cue: IntroAudioCueSpec, onComplete: () => void): void {
    this.teardownImmediate();
    const myGen = ++this.generation;
    this.currentCue = cue;
    this.onCompleteCb = onComplete;
    this.completedFired = false;

    this.setState({
      isWaitingForStart: true,
      isPreparing: false,
      isPlaying: false,
      isFadingOut: false,
      isSilentFallback: false,
      autoplayBlocked: false,
      elapsedMs: 0,
      durationMs: cue.durationMs,
      hasCompleted: false,
    });

    if (cue.localAssetUrl) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = cue.localAssetUrl;
      audio.volume = 1;
      audio.load();
      if (this.generation === myGen) {
        this.audio = audio;
      } else {
        this.teardownAudio(audio);
      }
    }
  }

  /**
   * Synchronously starts playback inside a user's "Start" click event.
   */
  startFromUserGesture(): void {
    const cue = this.currentCue;
    if (!cue || this.completedFired) return;

    const myGen = this.generation;
    let audio = this.audio;
    const isLocal = Boolean(cue.localAssetUrl);

    if (!audio && cue.localAssetUrl) {
      audio = new Audio();
      audio.preload = 'auto';
      audio.src = cue.localAssetUrl;
      this.audio = audio;
    }

    if (!audio) {
      // Fallback to remote resolution if no local asset URL
      this.playCue(cue, this.onCompleteCb ?? (() => {}));
      return;
    }

    const trackDurMs =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.round(audio.duration * 1000)
        : cue.durationMs;
    const win = computeIntroPlaybackWindow(cue, trackDurMs, isLocal);
    this.currentWindow = win;

    try {
      audio.currentTime = win.seekToMs / 1000;
    } catch {
      // Ignore seek errors before metadata is loaded
    }
    audio.muted = false;
    audio.volume = 1;

    this.setState({
      isWaitingForStart: false,
      isPreparing: true,
      isPlaying: false,
      isFadingOut: false,
      isSilentFallback: false,
      autoplayBlocked: false,
      elapsedMs: 0,
      durationMs: win.playDurationMs,
      hasCompleted: false,
    });

    audio
      .play()
      .then(() => {
        if (this.generation !== myGen || this.audio !== audio) {
          this.teardownAudio(audio);
          return;
        }
        const resolvedDurMs =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? Math.round(audio.duration * 1000)
            : cue.durationMs;
        const refinedWin = computeIntroPlaybackWindow(cue, resolvedDurMs, isLocal);
        this.currentWindow = refinedWin;
        this.startAudioTracking(audio, refinedWin, myGen);
      })
      .catch(() => {
        if (this.generation !== myGen) {
          this.teardownAudio(audio);
          return;
        }
        this.teardownImmediate();
        this.runSilentCountdown(cue.durationMs, myGen);
      });
  }

  /**
   * Automatically resolves and plays an intro cue (used for Phases 1–5 Era Intro Curtains).
   */
  playCue(cue: IntroAudioCueSpec, onComplete: () => void): void {
    this.teardownImmediate();
    const myGen = ++this.generation;
    this.currentCue = cue;
    this.onCompleteCb = onComplete;
    this.completedFired = false;

    this.setState({
      isWaitingForStart: false,
      isPreparing: true,
      isPlaying: false,
      isFadingOut: false,
      isSilentFallback: false,
      autoplayBlocked: false,
      elapsedMs: 0,
      durationMs: cue.durationMs,
      hasCompleted: false,
    });

    void this.resolveAndStart(cue, myGen, false);
  }

  private async resolveAndStart(
    cue: IntroAudioCueSpec,
    myGen: number,
    forceRefresh: boolean,
  ): Promise<void> {
    const resolved = await introAudioResolver.resolve(cue, forceRefresh);
    if (this.generation !== myGen) return;

    if (resolved.kind === 'unavailable') {
      this.runSilentCountdown(cue.durationMs, myGen);
      return;
    }

    const isLocal = resolved.kind === 'local';
    const audio = new Audio();
    audio.preload = 'auto';
    if (!isLocal) {
      audio.crossOrigin = 'anonymous';
    }
    audio.src = resolved.url;
    audio.volume = 1;
    this.audio = audio;

    const handleLoadFailure = () => {
      if (this.generation !== myGen) {
        this.teardownAudio(audio);
        return;
      }
      if (resolved.kind === 'remote' && resolved.fromDiskCache && !forceRefresh) {
        introAudioResolver.invalidateCachedUrl(cue);
        this.teardownImmediate();
        void this.resolveAndStart(cue, myGen, true);
        return;
      }
      this.teardownImmediate();
      this.runSilentCountdown(cue.durationMs, myGen);
    };

    const startPreparedPlayback = () => {
      this.clearStallTimeout();
      if (this.generation !== myGen || this.audio !== audio) {
        this.teardownAudio(audio);
        return;
      }
      const trackDurMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.round(audio.duration * 1000)
          : cue.durationMs;
      const win = computeIntroPlaybackWindow(cue, trackDurMs, isLocal);
      this.currentWindow = win;

      if (win.seekToMs > 0) {
        try {
          audio.currentTime = win.seekToMs / 1000;
        } catch {
          // Ignore seek errors on streaming media before seekable
        }
      }

      audio
        .play()
        .then(() => {
          if (this.generation !== myGen || this.audio !== audio) {
            this.teardownAudio(audio);
            return;
          }
          this.startAudioTracking(audio, win, myGen);
        })
        .catch(() => {
          if (this.generation !== myGen || this.audio !== audio) {
            this.teardownAudio(audio);
            return;
          }
          this.setState({
            isWaitingForStart: false,
            isPreparing: false,
            isPlaying: false,
            isFadingOut: false,
            isSilentFallback: false,
            autoplayBlocked: true,
            elapsedMs: 0,
            durationMs: win.playDurationMs,
            hasCompleted: false,
          });
        });
    };

    audio.addEventListener('error', handleLoadFailure, { once: true });

    if (audio.readyState >= 1) {
      startPreparedPlayback();
    } else {
      let started = false;
      const onMeta = () => {
        if (started) return;
        started = true;
        startPreparedPlayback();
      };
      audio.addEventListener('loadedmetadata', onMeta, { once: true });
      audio.addEventListener('canplay', onMeta, { once: true });
      this.clearStallTimeout();
      this.stallTimeoutId = window.setTimeout(() => {
        if (this.generation === myGen && !started) {
          started = true;
          handleLoadFailure();
        }
      }, 6500);
    }
  }

  /**
   * Called directly inside a user tap/click event when browser autoplay was blocked.
   */
  unmuteAndPlay(): void {
    const myGen = this.generation;
    const audio = this.audio;
    const cue = this.currentCue;
    if (!audio || !cue) return;

    const win =
      this.currentWindow ??
      computeIntroPlaybackWindow(
        cue,
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.round(audio.duration * 1000)
          : cue.durationMs,
        Boolean(cue.localAssetUrl),
      );
    this.currentWindow = win;

    try {
      audio.currentTime = win.seekToMs / 1000;
    } catch {
      // Ignore seek errors
    }
    audio.muted = false;
    audio.volume = 1;

    audio
      .play()
      .then(() => {
        if (this.generation !== myGen || this.audio !== audio) {
          this.teardownAudio(audio);
          return;
        }
        this.startAudioTracking(audio, win, myGen);
      })
      .catch(() => {
        if (this.generation !== myGen) {
          this.teardownAudio(audio);
          return;
        }
        this.runSilentCountdown(win.playDurationMs, myGen);
      });
  }

  private startAudioTracking(
    audio: HTMLAudioElement,
    win: ResolvedIntroPlaybackWindow,
    myGen: number,
  ): void {
    this.clearTick();
    const wallStart = Date.now();

    this.setState({
      isWaitingForStart: false,
      isPreparing: false,
      isPlaying: true,
      isFadingOut: false,
      isSilentFallback: false,
      autoplayBlocked: false,
      elapsedMs: 0,
      durationMs: win.playDurationMs,
      hasCompleted: false,
    });

    audio.addEventListener(
      'ended',
      () => {
        if (this.generation !== myGen) return;
        this.finishNaturally(win.playDurationMs);
      },
      { once: true },
    );

    this.tickIntervalId = window.setInterval(() => {
      if (this.generation !== myGen || this.audio !== audio) {
        this.clearTick();
        return;
      }

      const audioElapsed = Math.round(audio.currentTime * 1000) - win.seekToMs;
      const wallElapsed = Date.now() - wallStart;
      const elapsedMs = Math.max(0, audioElapsed > 0 ? audioElapsed : wallElapsed);
      const remainingMs = win.playDurationMs - elapsedMs;

      if (remainingMs <= 0) {
        this.finishNaturally(win.playDurationMs);
        return;
      }

      const isFading = remainingMs <= win.fadeOutWindowMs;
      if (isFading) {
        const linear = Math.max(0, Math.min(1, remainingMs / win.fadeOutWindowMs));
        audio.volume = linear * linear;
      } else {
        audio.volume = 1;
      }

      this.setState({
        isWaitingForStart: false,
        isPreparing: false,
        isPlaying: true,
        isFadingOut: isFading,
        isSilentFallback: false,
        autoplayBlocked: false,
        elapsedMs: Math.min(elapsedMs, win.playDurationMs),
        durationMs: win.playDurationMs,
        hasCompleted: false,
      });
    }, 60);
  }

  private runSilentCountdown(durationMs: number, myGen: number): void {
    this.clearTick();
    const safeDuration = Math.min(durationMs, 4_500);
    const start = Date.now();

    this.setState({
      isWaitingForStart: false,
      isPreparing: false,
      isPlaying: true,
      isFadingOut: false,
      isSilentFallback: true,
      autoplayBlocked: false,
      elapsedMs: 0,
      durationMs: safeDuration,
      hasCompleted: false,
    });

    this.tickIntervalId = window.setInterval(() => {
      if (this.generation !== myGen) {
        this.clearTick();
        return;
      }
      const elapsed = Date.now() - start;
      if (elapsed >= safeDuration) {
        this.finishNaturally(safeDuration);
        return;
      }
      this.setState({
        isWaitingForStart: false,
        isPreparing: false,
        isPlaying: true,
        isFadingOut: safeDuration - elapsed <= 1_000,
        isSilentFallback: true,
        autoplayBlocked: false,
        elapsedMs: elapsed,
        durationMs: safeDuration,
        hasCompleted: false,
      });
    }, 80);
  }

  private finishNaturally(durationMs: number): void {
    if (this.completedFired) return;
    this.completedFired = true;
    this.teardownImmediate();
    this.setState({
      isWaitingForStart: false,
      isPreparing: false,
      isPlaying: false,
      isFadingOut: false,
      isSilentFallback: this.state.isSilentFallback,
      autoplayBlocked: false,
      elapsedMs: durationMs,
      durationMs,
      hasCompleted: true,
    });
    const cb = this.onCompleteCb;
    this.onCompleteCb = null;
    cb?.();
  }

  /**
   * Immediately stops and unloads the intro audio with zero overlap before advancing.
   */
  stopImmediately(onDone?: () => void): void {
    const alreadyDone = this.completedFired;
    this.completedFired = true;
    this.generation += 1;
    this.onCompleteCb = null;
    this.teardownImmediate();
    this.setState({
      ...this.state,
      isWaitingForStart: false,
      isPreparing: false,
      isPlaying: false,
      isFadingOut: false,
      autoplayBlocked: false,
      hasCompleted: true,
    });
    if (!alreadyDone) {
      onDone?.();
    } else if (onDone) {
      onDone();
    }
  }

  release(): void {
    this.generation += 1;
    this.completedFired = true;
    this.onCompleteCb = null;
    this.teardownImmediate();
    this.listeners.clear();
  }

  private clearTick(): void {
    if (this.tickIntervalId !== null) {
      window.clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
  }

  private clearStallTimeout(): void {
    if (this.stallTimeoutId !== null) {
      window.clearTimeout(this.stallTimeoutId);
      this.stallTimeoutId = null;
    }
  }

  private teardownAudio(audio: HTMLAudioElement): void {
    try {
      audio.muted = true;
      audio.volume = 0;
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // Ignore teardown errors
    }
  }

  private teardownImmediate(): void {
    this.clearTick();
    this.clearStallTimeout();
    if (this.audio) {
      const target = this.audio;
      this.audio = null;
      this.teardownAudio(target);
    }
  }
}
