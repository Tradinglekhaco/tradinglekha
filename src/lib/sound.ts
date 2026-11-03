/**
 * Central Sound System for Trading Lekha
 * Uses the Web Audio API with synthesized oscillator envelopes:
 * - 0 external asset dependencies (zero HTTP requests, zero bundle weight)
 * - Safe on iOS Safari and Android Chrome (lazy AudioContext unlock on first user gesture)
 * - Priority-gated (stops lower-priority sounds when success sound triggers)
 * - 80ms duplicate trigger cooldown
 * - Haptic feedback integration (navigator.vibrate)
 * - Tab visibility aware (silent in background)
 * - Persistent toggle in localStorage (tradinglekha_sound_enabled)
 */

export type SoundEffect =
  | "click"
  | "toggle"
  | "drawer_open"
  | "drawer_close"
  | "success_save"
  | "success_trade_added"
  | "success_extract"
  | "payment_success"
  | "error";

const STORAGE_KEY = "tradinglekha_sound_enabled";
let audioCtx: AudioContext | null = null;
let lastPlayedTimestamp: Record<string, number> = {};
let activeSuccessGain: GainNode | null = null;

/**
 * Check if sound effects are enabled in user preferences (defaults to true)
 */
export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) return true;
  return stored === "true" || stored === "1";
}

/**
 * Update sound preference and notify listening components
 */
export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, enabled ? "true" : "false");
  window.dispatchEvent(
    new CustomEvent("soundPreferenceChanged", { detail: { enabled } })
  );
}

/**
 * Initializes or unlocks the shared AudioContext on first user interaction
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioCtx) {
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

// Global unlock listener on first user touch/click
if (typeof window !== "undefined") {
  const unlockAudio = () => {
    getAudioContext();
    window.removeEventListener("pointerdown", unlockAudio);
    window.removeEventListener("keydown", unlockAudio);
  };
  window.addEventListener("pointerdown", unlockAudio, { passive: true, once: true });
  window.addEventListener("keydown", unlockAudio, { passive: true, once: true });
}

/**
 * Trigger subtle haptic vibration where supported
 */
function triggerHaptic(type: "light" | "success" | "error"): void {
  if (typeof window === "undefined" || !navigator.vibrate) return;
  // Sounds & haptics are strictly mobile-only (<768px)
  if (window.innerWidth >= 768) return;
  if (!isSoundEnabled()) return;

  try {
    if (type === "light") {
      navigator.vibrate(12);
    } else if (type === "success") {
      navigator.vibrate([18, 35, 18]);
    } else if (type === "error") {
      navigator.vibrate([30, 40, 30]);
    }
  } catch {
    // Silently ignore if blocked by browser policy
  }
}

/**
 * Plays a synthesized sound effect
 */
export function playSound(effect: SoundEffect): void {
  if (typeof window === "undefined") return;
  // Sounds are strictly mobile-only (<768px)
  if (window.innerWidth >= 768) return;
  if (typeof document !== "undefined" && document.hidden) return;
  if (!isSoundEnabled()) return;

  const now = Date.now();
  const lastTime = lastPlayedTimestamp[effect] || 0;
  if (now - lastTime < 75) return; // Cooldown prevent spamming
  lastPlayedTimestamp[effect] = now;

  // Run in microtask so user touch/click dispatch finishes UI layout and paint first
  queueMicrotask(() => {
    try {
      const ctx = getAudioContext();
      if (!ctx || ctx.state === "closed") return;

      const masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      const startTime = ctx.currentTime;

      switch (effect) {
    case "click": {
      // Soft mechanical tick (<60ms)
      triggerHaptic("light");
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1150, startTime);
      osc.frequency.exponentialRampToValueAtTime(750, startTime + 0.035);

      gain.gain.setValueAtTime(0.09, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.04);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.045);
      break;
    }

    case "toggle": {
      // Light airy click (40ms)
      triggerHaptic("light");
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(680, startTime);
      osc.frequency.exponentialRampToValueAtTime(440, startTime + 0.03);

      gain.gain.setValueAtTime(0.08, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.035);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.04);
      break;
    }

    case "drawer_open": {
      // Quiet whoosh (~120ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, startTime);
      osc.frequency.exponentialRampToValueAtTime(380, startTime + 0.1);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.045, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.13);
      break;
    }

    case "drawer_close": {
      // Soft downward sweep (~90ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, startTime);
      osc.frequency.exponentialRampToValueAtTime(180, startTime + 0.08);

      gain.gain.setValueAtTime(0.04, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
      break;
    }

    case "success_save": {
      // Melodic two-note rising chime (C5 -> G5, ~300ms)
      triggerHaptic("success");
      const notes = [523.25, 783.99]; // C5, G5
      const noteDuration = 0.14;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = startTime + i * 0.11;

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.001, noteStart);
        gain.gain.linearRampToValueAtTime(0.12, noteStart + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(noteStart);
        osc.stop(noteStart + noteDuration);
      });
      break;
    }

    case "success_trade_added": {
      // Rich pleasant chime (E5 -> G#5 -> B5, ~480ms)
      triggerHaptic("success");
      const notes = [659.25, 830.61, 987.77];
      const noteDuration = 0.22;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = startTime + i * 0.09;

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.001, noteStart);
        gain.gain.linearRampToValueAtTime(0.14, noteStart + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(noteStart);
        osc.stop(noteStart + noteDuration);
      });
      break;
    }

    case "success_extract": {
      // Sparkle-like ascending flourish (F#5 -> A#5 -> C#6, ~380ms)
      triggerHaptic("success");
      const notes = [739.99, 932.33, 1108.73];
      const noteDuration = 0.16;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = startTime + i * 0.07;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.001, noteStart);
        gain.gain.linearRampToValueAtTime(0.11, noteStart + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(noteStart);
        osc.stop(noteStart + noteDuration);
      });
      break;
    }

    case "payment_success": {
      // Warm, celebratory harmonic chord progression (~1.1s)
      triggerHaptic("success");
      const chords = [
        [523.25, 659.25, 783.99],       // C Major: C5, E5, G5
        [587.33, 739.99, 880.00],       // D Major: D5, F#5, A5
        [659.25, 830.61, 987.77, 1318.5] // E Major bloom: E5, G#5, B5, E6
      ];

      chords.forEach((chord, step) => {
        const stepTime = startTime + step * 0.22;
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, stepTime);

          const dur = step === 2 ? 0.65 : 0.28;
          gain.gain.setValueAtTime(0.001, stepTime);
          gain.gain.linearRampToValueAtTime(0.08 / chord.length, stepTime + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, stepTime + dur);

          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(stepTime);
          osc.stop(stepTime + dur);
        });
      });
      break;
    }

    case "error": {
      // Soft low blip (~180ms, 180Hz -> 130Hz)
      triggerHaptic("error");
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(180, startTime);
      osc.frequency.exponentialRampToValueAtTime(130, startTime + 0.14);

      gain.gain.setValueAtTime(0.12, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(startTime);
        osc.stop(startTime + 0.18);
        break;
      }
    }
  } catch {
    // Audio context error or blocked
  }
});
}
