"use client";

import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";

/**
 * /about audio analysis, shared by every visual on the page (the r20 Sunflower
 * Silk renderer in components/AboutSunflowerSilk.tsx, the playing indicator).
 *
 * This is the only gain stage and the only lag in the chain: visuals read these
 * envelopes and events directly. Never multiply by `gain` again or add another
 * slow follower downstream (r19 did both: the dial became quadratic and a ~1s
 * peak-hold flattened every kick into a constant).
 *
 * Mirrors a TD audioAnalysis network, in this order:
 *   Audio Spectrum CHOP  -> getByteFrequencyData on the live AnalyserNode
 *   band split           -> sub/bass 30–150 Hz, mids 150–2k, treble 2k–9k, + 24 log bands
 *   Math CHOP (auto-gain)-> each band normalised against its own running mean / peak
 *   Math CHOP (gain)     -> master gain x per-band gain (DialKit)
 *   Lag CHOP             -> fast attack, organic release (big peaks fall quickly,
 *                           the tail lingers), DialKit attack / release. This is
 *                           the only lag in the chain (40ms / 220ms by default):
 *                           the field reads these envelopes directly, so kicks,
 *                           basslines and hi-hat phrasing stay visible.
 *   Lookup CHOP          -> nonlinear contrast: dynamic floor + power curve, scaled by
 *                           the loudness regime, so quiet passages breathe and loud
 *                           ones open up (no uniform drone)
 *   spectral flux        -> half-wave-rectified frame-to-frame rise over the 24 log
 *                           bands: onset sharpness (snares, hats, vocal entries)
 *   kick detector        -> bass onset vs its short moving average -> decaying impulse
 *   snap detector        -> high-band flux peak -> short, crisp impulse (hats/snares)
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
  /** Low-mid (150–500 Hz) envelope: body of vocals / keys; breathes the silk widths. */
  lowMid: number;
  /** Spectral flux envelope over the whole spectrum (onset sharpness), 0..1. */
  flux: number;
  /** High-band transient impulse (hi-hats, snares, sibilants): jumps, decays fast. */
  snap: number;
  /** Increments on every detected high-band transient. */
  snapSeq: number;
  /** Strength (0..1) of the most recent high-band transient. */
  snapStrength: number;
  /** Slow loudness regime, 0 = quiet passage .. 1 = the loudest part of the track. */
  dynamics: number;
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
  /** Contrast curve exponent (1 = linear; higher = quiet sinks, peaks pop). */
  contrast?: number;
  /** Spectral flux gain. */
  fluxGain?: number;
  /** High-band transient trigger, fraction of the strongest recent flux (0..1). */
  snapThreshold?: number;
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
    lowMid: 0,
    flux: 0,
    snap: 0,
    snapSeq: 0,
    snapStrength: 0,
    dynamics: 0,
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

/**
 * Fast attack, organic release: the release time scales with how far the envelope
 * has to fall, so a hit snaps back quickly from its peak and then lingers in a soft
 * tail (like a struck membrane) instead of a single linear-feeling exponential.
 */
function followOrganic(env: number, target: number, dt: number, attackS: number, releaseS: number): number {
  if (target > env) return follow(env, target, dt, attackS, attackS);
  const drop = env - target;
  const tau = releaseS * (0.45 + 0.9 * (1 - Math.min(1, drop * 1.6)));
  return follow(env, target, dt, attackS, tau);
}

/**
 * Nonlinear contrast (TD Lookup CHOP): values under a dynamic floor sink to zero,
 * the rest follow a power curve, and the whole thing is scaled by the loudness
 * regime so a quiet verse breathes at a fraction of a loud chorus.
 */
function contrastCurve(x: number, gamma: number, dynamics: number): number {
  const floor = 0.06 + 0.1 * (1 - dynamics);
  const v = x <= floor ? 0 : (x - floor) / (1 - floor);
  return Math.pow(Math.min(1, v), gamma) * (0.42 + 0.58 * dynamics);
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

/** Spectral flux state: previous raw log-band frame, running peaks, snap refractory. */
type FluxState = {
  prev: Float32Array;
  primed: boolean;
  peak: number;
  hiPeak: number;
  hiPrev: number;
  hold: number;
  /** Slow loudness regime: long mean and slow-decay peak of raw level. */
  loudMean: number;
  loudPeak: number;
};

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
  const envRef = useRef({ bass: 0, mid: 0, treble: 0, level: 0, lowMid: 0 });
  const kickRef = useRef<KickState>({ avg: 0, prev: 0, hold: 0, peak: 0.03 });
  const fluxRef = useRef<FluxState>({
    prev: new Float32Array(R11_SPECTRUM_BANDS),
    primed: false,
    peak: 0.02,
    hiPeak: 0.02,
    hiPrev: 0,
    hold: 0,
    loudMean: 0,
    loudPeak: 0.05,
  });
  const rawSpecRef = useRef(new Float32Array(R11_SPECTRUM_BANDS));
  const bufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    if (!normsRef.current) {
      const mk = () => ({ mean: 0, peak: 0.1 });
      normsRef.current = {
        bands: [mk(), mk(), mk(), mk(), mk()],
        spec: Array.from({ length: R11_SPECTRUM_BANDS }, mk),
      };
    }
    const norms = normsRef.current;
    const env = envRef.current;
    const ks = kickRef.current;
    const fx = fluxRef.current;
    const rawSpec = rawSpecRef.current;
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
      const gamma = Math.max(0.5, tune?.contrast ?? 1.5);
      const fluxGain = tune?.fluxGain ?? 1;
      const snapThreshold = tune?.snapThreshold ?? 0.55;
      const analyser = analyserRef.current;
      const wanted = isPlaying && visible && !reduced && analyser !== null;
      const live = wanted && tune?.reactive !== false;

      let tBass = 0;
      let tMid = 0;
      let tTreble = 0;
      let tLevel = 0;
      let tLowMid = 0;
      let tFlux = 0;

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
        const rawLowMid = bandAverage(buf, hzToBin(150), hzToBin(500));

        // Loudness regime: where this moment sits between the track's quiet floor
        // (~6s mean) and its loud ceiling (peak decaying over ~10s).
        fx.loudMean += (rawLevel - fx.loudMean) * (1 - Math.exp(-dt / 6));
        fx.loudPeak = Math.max(rawLevel, fx.loudPeak * Math.exp(-dt / 10), 0.05);
        const regime = Math.min(1, Math.max(0, (rawLevel - fx.loudMean * 0.6) / Math.max(0.04, fx.loudPeak - fx.loudMean * 0.6)));
        b.dynamics = follow(b.dynamics, regime, dt, 0.25, 1.4);

        tBass = contrastCurve(normalise(norms.bands[0], rawBass, dt), gamma, b.dynamics);
        tMid = contrastCurve(normalise(norms.bands[1], rawMid, dt), gamma * 0.85, b.dynamics);
        tTreble = contrastCurve(normalise(norms.bands[2], rawTreble, dt), gamma * 1.1, b.dynamics);
        tLowMid = contrastCurve(normalise(norms.bands[4], rawLowMid, dt), gamma * 0.85, b.dynamics);
        // Level keeps more absolute loudness so quiet intros read quieter.
        tLevel = Math.min(1, rawLevel * 0.55 + normalise(norms.bands[3], rawLevel, dt) * 0.45) * (0.55 + 0.45 * b.dynamics);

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
          rawSpec[i] = raw;
          const n = normalise(norms.spec[i], raw, dt);
          // Blend adaptive contrast with absolute energy so the shape stays musical,
          // then the same nonlinear curve as the bands.
          const shaped = contrastCurve(Math.min(1, n * 0.5 + raw * 0.5), gamma * 0.8, b.dynamics);
          const target = clampGain(shaped * master);
          b.spectrum[i] = followOrganic(b.spectrum[i], target, dt, attack, release);
        }

        // ── Spectral flux: summed positive change per band since the last frame,
        // normalised by a decaying peak. The high half (>~1.6 kHz) also feeds the
        // snap trigger: rising edge, adaptive threshold, 70ms refractory.
        let fluxAll = 0;
        let fluxHi = 0;
        const hiFrom = Math.floor(R11_SPECTRUM_BANDS * 0.55);
        if (fx.primed) {
          for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
            const d = rawSpec[i] - fx.prev[i];
            if (d > 0) {
              fluxAll += d;
              if (i >= hiFrom) fluxHi += d * 1.4;
            }
          }
        }
        fx.prev.set(rawSpec);
        fx.primed = true;
        fx.peak = Math.max(fluxAll, fx.peak * Math.exp(-dt / 2), 0.02);
        fx.hiPeak = Math.max(fluxHi, fx.hiPeak * Math.exp(-dt / 1.5), 0.02);
        tFlux = Math.min(1, Math.pow(fluxAll / fx.peak, 1.3) * fluxGain);

        fx.hold = Math.max(0, fx.hold - dt);
        const hiNorm = fluxHi / fx.hiPeak;
        if (fx.hold <= 0 && fluxHi > fx.hiPrev && fluxHi > 0.015 && hiNorm >= snapThreshold) {
          const strength = Math.min(1, (0.3 + 0.7 * hiNorm) * (0.6 + 0.4 * b.dynamics));
          b.snap = Math.max(b.snap, strength);
          b.snapStrength = strength;
          b.snapSeq += 1;
          fx.hold = 0.07;
        }
        fx.hiPrev = fluxHi;
      } else {
        ks.avg = 0;
        ks.prev = 0;
        ks.peak = 0.03;
        fx.primed = false;
        fx.hiPrev = 0;
        b.dynamics = follow(b.dynamics, 0, dt, 0.25, 0.8);
        for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
          b.spectrum[i] = follow(b.spectrum[i], 0, dt, attack, release);
        }
      }

      env.bass = followOrganic(env.bass, tBass, dt, attack, release);
      env.mid = followOrganic(env.mid, tMid, dt, attack * 1.4, release);
      env.treble = followOrganic(env.treble, tTreble, dt, attack * 0.6, release * 0.5);
      env.level = follow(env.level, tLevel, dt, attack, release);
      env.lowMid = followOrganic(env.lowMid, tLowMid, dt, attack * 1.6, release * 1.3);
      b.bass = clampGain(env.bass * master * (tune?.bassGain ?? 1));
      b.mid = clampGain(env.mid * master * (tune?.midGain ?? 1));
      b.treble = clampGain(env.treble * master * (tune?.trebleGain ?? 1));
      b.level = clampGain(env.level * master);
      b.lowMid = clampGain(env.lowMid * master * (tune?.midGain ?? 1));
      // Flux: near-instant attack, ~90ms fall, so it reads as sharpness, not loudness.
      b.flux = follow(b.flux, tFlux, dt, 0.008, 0.09);
      b.kick *= Math.exp(-dt / Math.max(0.03, (tune?.kickDecayMs ?? 420) / 1000));
      if (b.kick < 0.001) b.kick = 0;
      b.snap *= Math.exp(-dt / 0.09);
      if (b.snap < 0.001) b.snap = 0;
      b.playing = follow(b.playing, live ? 1 : 0, dt, 0.35, 0.6);

      const settled =
        !wanted &&
        b.playing < 0.002 &&
        env.bass < 0.002 &&
        env.mid < 0.002 &&
        env.treble < 0.002 &&
        env.lowMid < 0.002 &&
        b.flux < 0.002 &&
        b.kick === 0 &&
        b.snap === 0;
      if (settled) {
        env.bass = env.mid = env.treble = env.level = env.lowMid = 0;
        b.bass = b.mid = b.treble = b.level = b.playing = b.lowMid = b.flux = b.dynamics = 0;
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
