"use client";

import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";

/**
 * About r11 (?about=h&player=k) audio analysis, shared by every TouchDesigner-style
 * visual on the page (album halftone, page patches, the playing indicator).
 *
 * Mirrors a TD audioAnalysis network, in this order:
 *   Audio Spectrum CHOP  -> getByteFrequencyData on the live AnalyserNode
 *   band split           -> sub/bass 30–150 Hz, mids 150–2k, treble 2k–9k, + 24 log bands
 *   Math CHOP (auto-gain)-> each band normalised against its own running mean / peak
 *   Math CHOP (gain)     -> master gain x per-band gain (DialKit)
 *   Lag CHOP             -> one-pole envelope, fast attack / slow release (DialKit)
 *   kick detector        -> bass onset vs its short moving average -> decaying impulse
 * Nothing moves with audio unless audio is actually playing: there is no synthetic
 * floor motion.
 */

/** Log-spaced spectrum bands used by the album halftone (bass at index 0). */
export const R11_SPECTRUM_BANDS = 24;

export type R11AudioBands = {
  /** Gained, envelope-followed band energies, 0..~1.4. */
  bass: number;
  mid: number;
  treble: number;
  /** Overall loudness envelope (master gain applied), 0..~1.4. */
  level: number;
  /** Per-band envelopes, low -> high, 0..~1.4 (master gain applied). */
  spectrum: Float32Array;
  /** 0..1, eases toward 1 while audio is playing and back to 0 when paused. */
  playing: number;
  /** Kick impulse: jumps to the onset strength (0..1) and decays exponentially. */
  kick: number;
  /** Increments on every detected kick, so visuals can spawn one burst per hit. */
  kickSeq: number;
  /** Strength (0..1) of the most recent kick. */
  kickStrength: number;
};

export type R11AudioTuning = {
  /** Envelope attack / release, ms (TD Lag CHOP). */
  attackMs: number;
  releaseMs: number;
  /** Master and per-band gains (TD Math CHOP). */
  gain: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  /** Kick fires when the sub-bass rise above its moving average reaches this
   * fraction of the strongest recent rise (0..1; lower = more kicks). */
  kickThreshold: number;
  /** Kick impulse decay time, ms. */
  kickDecayMs: number;
  /** false = audio reactivity off (visuals hold their idle state). */
  reactive?: boolean;
};

export function createR11AudioBands(): R11AudioBands {
  return {
    bass: 0,
    mid: 0,
    treble: 0,
    level: 0,
    spectrum: new Float32Array(R11_SPECTRUM_BANDS),
    playing: 0,
    kick: 0,
    kickSeq: 0,
    kickStrength: 0,
  };
}

/** Per-band adaptive normaliser: slow mean (floor) and slow-decay peak (ceiling). */
type Norm = { mean: number; peak: number };

function normalise(n: Norm, x: number, dt: number): number {
  // Mean follows over ~1.6s, peak decays over ~3.5s but jumps up instantly.
  n.mean += (x - n.mean) * (1 - Math.exp(-dt / 1.6));
  n.peak = Math.max(x, n.peak * Math.exp(-dt / 3.5), n.mean + 0.06);
  const lo = n.mean * 0.72;
  const hi = Math.max(n.peak, lo + 0.08);
  const v = (x - lo) / (hi - lo);
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** One-pole envelope follower with separate attack and release time constants. */
function follow(env: number, target: number, dt: number, attackS: number, releaseS: number): number {
  const tau = target > env ? attackS : releaseS;
  return env + (target - env) * (1 - Math.exp(-dt / Math.max(0.001, tau)));
}

function bandAverage(buf: Uint8Array, from: number, to: number): number {
  const a = Math.max(1, Math.floor(from));
  const b = Math.max(a + 1, Math.min(buf.length, Math.ceil(to)));
  let sum = 0;
  for (let i = a; i < b; i++) sum += buf[i];
  return sum / ((b - a) * 255);
}

/** Kick detector state: short moving average of low-end energy + refractory timer. */
type KickState = { avg: number; prev: number; hold: number; peak: number };

const clampGain = (v: number) => (v > 1.4 ? 1.4 : v);

/**
 * Runs one rAF loop that reads the AnalyserNode and writes gained band envelopes and
 * the kick impulse into the returned ref. Consumers read `ref.current` from their own
 * draw loops, so nothing re-renders. The loop stops once paused audio has released.
 */
export function useR11AudioBands(
  analyserRef: RefObject<AnalyserNode | null>,
  isPlaying: boolean,
  visible: boolean,
  tuningRef: RefObject<R11AudioTuning>,
): MutableRefObject<R11AudioBands> {
  const bandsRef = useRef<R11AudioBands>(createR11AudioBands());
  const normsRef = useRef<{ bands: Norm[]; spec: Norm[] } | null>(null);
  const envRef = useRef({ bass: 0, mid: 0, treble: 0, level: 0 });
  const kickRef = useRef<KickState>({ avg: 0, prev: 0, hold: 0, peak: 0.03 });
  const bufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    if (!normsRef.current) {
      const mk = () => ({ mean: 0, peak: 0.1 });
      normsRef.current = {
        bands: [mk(), mk(), mk(), mk()],
        spec: Array.from({ length: R11_SPECTRUM_BANDS }, mk),
      };
    }
    const norms = normsRef.current;
    const env = envRef.current;
    const ks = kickRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (process.env.NODE_ENV !== "production") {
      // Dev-only probe for verifying the analysis (kick count, envelopes) in tests.
      (window as unknown as { __r11Bands?: R11AudioBands }).__r11Bands = bandsRef.current;
    }
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      raf = 0;
      const dt = last > 0 ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const b = bandsRef.current;
      const tune = tuningRef.current;
      const attack = (tune?.attackMs ?? 55) / 1000;
      const release = (tune?.releaseMs ?? 340) / 1000;
      const master = tune?.gain ?? 1;
      const analyser = analyserRef.current;
      const wanted = isPlaying && visible && !reduced && analyser !== null;
      const live = wanted && tune?.reactive !== false;

      let tBass = 0;
      let tMid = 0;
      let tTreble = 0;
      let tLevel = 0;

      if (live && analyser) {
        if (!bufRef.current || bufRef.current.length !== analyser.frequencyBinCount) {
          bufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
        const buf = bufRef.current;
        analyser.getByteFrequencyData(buf);
        const nyquist = analyser.context.sampleRate / 2;
        const hzToBin = (hz: number) => (hz / nyquist) * buf.length;

        const rawSub = bandAverage(buf, hzToBin(40), hzToBin(110));
        const rawBass = bandAverage(buf, hzToBin(30), hzToBin(150));
        const rawMid = bandAverage(buf, hzToBin(150), hzToBin(2000));
        const rawTreble = bandAverage(buf, hzToBin(2000), hzToBin(9000));
        const rawLevel = bandAverage(buf, hzToBin(30), hzToBin(9000));

        tBass = normalise(norms.bands[0], rawBass, dt);
        tMid = normalise(norms.bands[1], rawMid, dt);
        tTreble = normalise(norms.bands[2], rawTreble, dt);
        // Level keeps more absolute loudness so quiet intros read quieter.
        tLevel = Math.min(1, rawLevel * 0.55 + normalise(norms.bands[3], rawLevel, dt) * 0.45);

        // ── Kick: sub-bass onset vs its moving average (TD: Audio Filter low-pass ->
        // Analyze -> Trigger CHOP). The onset is how far the sub-bass rises above its
        // ~150ms moving average. It fires when that rise reaches `threshold` of the
        // strongest recent rise (a peak that decays over ~2.5s), so it adapts to each
        // mix: a sustained 808 doesn't fire constantly and quiet tracks still trigger.
        // Rising edge + 180ms refractory window: one hit, one kick (rolls and 16ths
        // collapse onto the beat).
        const threshold = tune?.kickThreshold ?? 0.6;
        ks.hold = Math.max(0, ks.hold - dt);
        const onset = Math.max(0, rawSub - ks.avg);
        const rising = rawSub > ks.prev;
        ks.peak = Math.max(onset, ks.peak * Math.exp(-dt / 2.5), 0.03);
        if (ks.hold <= 0 && rising && onset > 0.03 && onset >= ks.peak * threshold) {
          const strength = Math.min(1, 0.35 + 0.65 * (onset / ks.peak));
          b.kick = Math.max(b.kick, strength);
          b.kickStrength = strength;
          b.kickSeq += 1;
          ks.hold = 0.18;
        }
        ks.avg += (rawSub - ks.avg) * (1 - Math.exp(-dt / 0.15));
        ks.prev = rawSub;

        const lo = Math.log(45);
        const hi = Math.log(11000);
        for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
          const f0 = Math.exp(lo + ((hi - lo) * i) / R11_SPECTRUM_BANDS);
          const f1 = Math.exp(lo + ((hi - lo) * (i + 1)) / R11_SPECTRUM_BANDS);
          const raw = bandAverage(buf, hzToBin(f0), hzToBin(f1));
          const n = normalise(norms.spec[i], raw, dt);
          // Blend adaptive contrast with absolute energy so the shape stays musical.
          const target = clampGain(Math.min(1, n * 0.45 + raw * 0.55) * master);
          b.spectrum[i] = follow(b.spectrum[i], target, dt, attack, release);
        }
      } else {
        ks.avg = 0;
        ks.prev = 0;
        ks.peak = 0.03;
        for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
          b.spectrum[i] = follow(b.spectrum[i], 0, dt, attack, release);
        }
      }

      env.bass = follow(env.bass, tBass, dt, attack, release);
      env.mid = follow(env.mid, tMid, dt, attack * 1.4, release);
      env.treble = follow(env.treble, tTreble, dt, attack * 0.7, release * 0.6);
      env.level = follow(env.level, tLevel, dt, attack, release);
      b.bass = clampGain(env.bass * master * (tune?.bassGain ?? 1));
      b.mid = clampGain(env.mid * master * (tune?.midGain ?? 1));
      b.treble = clampGain(env.treble * master * (tune?.trebleGain ?? 1));
      b.level = clampGain(env.level * master);
      b.kick *= Math.exp(-dt / Math.max(0.03, (tune?.kickDecayMs ?? 420) / 1000));
      if (b.kick < 0.001) b.kick = 0;
      b.playing = follow(b.playing, live ? 1 : 0, dt, 0.35, 0.6);

      const settled =
        !wanted && b.playing < 0.002 && env.bass < 0.002 && env.mid < 0.002 && env.treble < 0.002 && b.kick === 0;
      if (settled) {
        env.bass = env.mid = env.treble = env.level = 0;
        b.bass = b.mid = b.treble = b.level = b.playing = 0;
        b.spectrum.fill(0);
        last = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && document.visibilityState !== "hidden") raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else {
        start();
      }
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [analyserRef, isPlaying, visible, tuningRef]);

  return bandsRef;
}
