"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { R11_SPECTRUM_BANDS } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

type Burst = { age: number; strength: number };
const MAX_BURSTS = 3;

/**
 * Album-color halftone behind the cover (About r11, ?about=h&player=k).
 *
 * A fixed square dot grid centred on the cover (instanced dot matrix: geometry never
 * moves, only each dot's scale and luminance). Read as a small TouchDesigner network:
 *
 *   idle pool   (Ramp TOP)      a round light pool behind the sleeve, pulled toward a
 *                               slowly drifting key light. This is all you see paused.
 *   radial EQ   (CHOP to TOP)   the 24 log bands wrap the pool: bass at the bottom,
 *                               treble at the top, mirrored. Each band pushes its side
 *                               outward and brightens it (deviation from the mean only,
 *                               so it never saturates into a ring).
 *   feedback    (Feedback TOP)  audio-driven dot energy is written into a per-dot buffer
 *                               that decays over `trailMs`, so peaks leave a short trail
 *                               as the shape retracts.
 *   kick ring   (Trigger CHOP)  each detected kick launches one clean ring of enlarged
 *                               dots from the sleeve edge outward; it fades with the
 *                               kick decay. No pointer ripples.
 *   treble                      fine luminance lift on the dots nearest the sleeve.
 */
export default function AboutAlbumHalftone({
  rgb,
  frame,
  boost,
  bandsRef,
  tuningRef,
  enabled,
}: {
  /** Theme-adapted album accent. */
  rgb: RGB;
  /** Size of whatever sits on the stage (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** Photographed artist hovered: a little more presence. */
  boost: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ rgb, frame, boost });
  useEffect(() => {
    targetRef.current = { rgb, frame, boost };
  }, [rgb, frame, boost]);

  const sim = useRef({
    t: 0,
    rgb: [...rgb] as RGB,
    hw: frame.w / 2,
    hh: frame.h / 2,
    boost: boost ? 1 : 0,
    /** Feedback buffer: one energy value per grid dot. */
    energy: new Float32Array(0),
    gridKey: "",
    bursts: [] as Burst[],
    lastKickSeq: 0,
  });

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () => bandsRef.current.playing > 0.01 || sim.current.bursts.length > 0;
    drawRef.current = (ctx, w, h, dt, reduced) => {
      const s = sim.current;
      const target = targetRef.current;
      const tune = tuningRef.current;
      const bands = bandsRef.current;
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.22);

      s.t += dt * tune.idleSpeed;
      s.rgb = [
        s.rgb[0] + (target.rgb[0] - s.rgb[0]) * k,
        s.rgb[1] + (target.rgb[1] - s.rgb[1]) * k,
        s.rgb[2] + (target.rgb[2] - s.rgb[2]) * k,
      ];
      const kf = reduced ? 1 : 1 - Math.exp(-dt / 0.12);
      s.hw += (target.frame.w / 2 - s.hw) * kf;
      s.hh += (target.frame.h / 2 - s.hh) * kf;
      s.boost += ((target.boost ? 1 : 0) - s.boost) * (reduced ? 1 : 1 - Math.exp(-dt / 0.2));

      const play = bands.playing;
      const bass = bands.bass;
      const treble = bands.treble;
      const level = bands.level;
      const intensity = tune.albumIntensity * (1 + s.boost * 0.22);
      const reach = tune.albumReach;
      const pitch = Math.max(3, tune.pitch);
      const maxD = pitch * tune.dotSize;
      const minD = Math.min(maxD, pitch * tune.minDot);
      const trailK = Math.exp(-dt / Math.max(0.02, tune.trailMs / 1000));

      const cx = w / 2;
      const cy = h / 2;
      const spec = bands.spectrum;
      const last = R11_SPECTRUM_BANDS - 1;
      const t = s.t;

      // ── Kick trigger -> one ring per hit.
      if (bands.kickSeq !== s.lastKickSeq) {
        s.lastKickSeq = bands.kickSeq;
        if (tune.albumKickRing && play > 0.3 && !reduced) {
          s.bursts.push({ age: 0, strength: bands.kickStrength });
          if (s.bursts.length > MAX_BURSTS) s.bursts.shift();
        }
      }
      const ringLife = Math.max(0.25, (tune.kickDecayMs / 1000) * 1.5);
      for (const b of s.bursts) b.age += dt;
      s.bursts = s.bursts.filter((b) => b.age < ringLife);

      let specMean = 0;
      for (let i = 0; i <= last; i++) specMean += spec[i];
      specMean /= R11_SPECTRUM_BANDS;

      // Round light pool behind the square sleeve. Its base radius sits between the
      // edge midpoints and the corners, so the corners poke out and the contours cross
      // the dot rows: light spilling from behind the cover, not a border.
      const half = Math.max(s.hw, s.hh);
      const baseR = half * 1.16 + reach * (0.32 + 0.04 * Math.sin(t * 0.5)) * (1 + s.boost * 0.35);
      const pumpR = play * (reach * 0.42 * Math.min(1.2, level) + bass * pitch * 1.3);
      const lightAngle = t * 0.16 + 0.9;
      const pull = 7 + 3 * Math.sin(t * 0.37);
      const pcx = cx + Math.cos(lightAngle) * pull;
      const pcy = cy + Math.sin(lightAngle) * pull;
      const maxR = half * 1.42 + reach + pitch;
      const inner = half * 0.92;
      const ringFrom = half * 1.02;
      // The ring dies before the canvas edge, so it is never cut into a square.
      const ringTo = Math.max(ringFrom + pitch * 4, Math.min(maxR + pitch, Math.min(w, h) / 2 - pitch * 1.5));

      const nx = Math.floor(cx / pitch);
      const ny = Math.floor(cy / pitch);
      const cols = nx * 2 + 1;
      const key = `${cols}x${ny * 2 + 1}`;
      if (s.gridKey !== key) {
        s.gridKey = key;
        s.energy = new Float32Array(cols * (ny * 2 + 1));
      }
      const energy = s.energy;
      const spectrumOn = tune.albumSpectrum && play > 0.001;

      ctx.fillStyle = `rgb(${Math.round(s.rgb[0])}, ${Math.round(s.rgb[1])}, ${Math.round(s.rgb[2])})`;

      for (let j = -ny; j <= ny; j++) {
        const dy = j * pitch;
        const qy = Math.abs(dy) - s.hh;
        const row = (j + ny) * cols;
        for (let i = -nx; i <= nx; i++) {
          const dx = i * pitch;
          const qx = Math.abs(dx) - s.hw;
          const idx = row + i + nx;
          // Under the sleeve, plus a hair of breathing room off its edge.
          if (qx <= 3 && qy <= 3) {
            energy[idx] = 0;
            continue;
          }

          const px = cx + dx - pcx;
          const py = cy + dy - pcy;
          const r = Math.sqrt(px * px + py * py);
          const rc = Math.sqrt(dx * dx + dy * dy);
          if (r > ringTo && rc > ringTo) {
            energy[idx] = 0;
            continue;
          }

          // Idle pool.
          const fall0 = Math.max(0, Math.min(1, (baseR - r) / Math.max(1, baseR - inner)));
          const base = fall0 * Math.sqrt(fall0);

          // Audio drive: bass/level pump + radial EQ, written through the feedback buffer.
          let drive = 0;
          let band = 0;
          if (play > 0.001) {
            let R = baseR + pumpR;
            if (spectrumOn) {
              const u = Math.atan2(Math.abs(dx), dy) / Math.PI;
              const f = u * last;
              const i0 = Math.floor(f);
              const i1 = Math.min(last, i0 + 1);
              band = spec[i0] + (spec[i1] - spec[i0]) * (f - i0);
              R += (band - specMean) * reach * 0.95 * play;
            }
            R = Math.min(maxR, R);
            const fall = Math.max(0, Math.min(1, (R - r) / Math.max(1, R - inner)));
            drive = Math.max(0, fall * Math.sqrt(fall) - base) * play;
          }
          const e = Math.max(energy[idx] * trailK, drive);
          energy[idx] = e < 0.002 ? 0 : e;

          // Kick rings: a crisp leading edge with a short soft tail behind it.
          let ring = 0;
          for (const b of s.bursts) {
            const p = b.age / ringLife;
            const rr = ringFrom + (ringTo - ringFrom) * (1 - (1 - p) * (1 - p));
            const d = (rc - rr) / pitch;
            const prof = d > 0 ? Math.exp(-d * d * 1.4) : Math.exp(-d * d * 0.35);
            ring += prof * b.strength * (1 - p) * (1 - p) * 0.75;
          }
          if (ring > 0) ring *= 1 - smoothstep(ringTo - pitch * 2, ringTo + pitch, rc);

          // Soft canvas-edge falloff: the field always fades out before the canvas
          // bounds, so no straight cut lines ever show.
          const edgeRoom = Math.min(cx - Math.abs(dx), cy - Math.abs(dy));
          const edgeFade = smoothstep(pitch * 0.5, pitch * 4.5, edgeRoom);
          if (edgeFade <= 0) {
            energy[idx] = 0;
            continue;
          }

          const edgeD = Math.max(qx, qy);
          const rim = 1 - smoothstep(0, pitch * 2.5, edgeD);
          let tone = base * (0.88 + bass * 0.16 * play) + e + ring + rim * treble * 0.14 * play;
          tone = Math.min(1, tone) * edgeFade;
          if (tone < 0.05) continue;

          const dia = minD + (maxD - minD) * Math.sqrt(tone) * Math.min(1.3, intensity);
          if (dia < 0.6) continue;
          // Luminance: tone, plus the band's own energy on its side of the pool.
          const lum = 0.2 + 0.62 * tone + band * 0.16 * play;
          ctx.globalAlpha = Math.min(1, lum * Math.min(1, intensity));
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, dia / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
