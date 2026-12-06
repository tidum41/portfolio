/**
 * Retargetable critically damped spring controller for the TOC active square.
 *
 * Drives `transform: translate3d(x, y, 0)` in a single rAF loop that runs only
 * while the square is in motion and sets `will-change: transform` only while
 * active. Mid-flight retargeting updates only the target coordinates while
 * preserving current position and velocity (C1 continuous).
 */

const OMEGA = 18; // rad/s — ~325ms short hop, ~485ms full Problem-to-Reflection glide
const SETTLE_PX = 0.3;
const SETTLE_VEL = 1.5;
const MAX_DT_S = 0.05;

export function createTocTrail(head: HTMLElement) {
  let x = 0;
  let y: number | null = null;
  let vx = 0;
  let vy = 0;
  let targetX = 0;
  let targetY = 0;
  let raf = 0;
  let last = 0;

  const writeHead = () => {
    head.style.transform = `translate3d(${x}px,${y}px,0)`;
  };

  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    head.style.willChange = "";
  };

  const tick = (now: number) => {
    const dt = Math.min(Math.max((now - last) / 1000, 0), MAX_DT_S);
    last = now;

    if (dt > 0) {
      const e = Math.exp(-OMEGA * dt);

      const dx = x - targetX;
      const cx = vx + OMEGA * dx;
      x = targetX + (dx + cx * dt) * e;
      vx = (cx - OMEGA * (dx + cx * dt)) * e;

      const dy = (y as number) - targetY;
      const cy = vy + OMEGA * dy;
      y = targetY + (dy + cy * dt) * e;
      vy = (cy - OMEGA * (dy + cy * dt)) * e;
    }

    const arrived =
      Math.abs(x - targetX) < SETTLE_PX &&
      Math.abs((y as number) - targetY) < SETTLE_PX &&
      Math.abs(vx) < SETTLE_VEL &&
      Math.abs(vy) < SETTLE_VEL;

    if (arrived) {
      x = targetX;
      y = targetY;
      vx = 0;
      vy = 0;
      writeHead();
      raf = 0;
      head.style.willChange = "";
      return;
    }

    writeHead();
    raf = requestAnimationFrame(tick);
  };

  return {
    moveTo(nextX: number, nextY: number, animate: boolean) {
      if (!animate || y === null) {
        stop();
        x = targetX = nextX;
        y = targetY = nextY;
        vx = 0;
        vy = 0;
        writeHead();
        return;
      }
      if (nextX === targetX && nextY === targetY) return;
      targetX = nextX;
      targetY = nextY;
      if (!raf) {
        last = performance.now();
        head.style.willChange = "transform";
        raf = requestAnimationFrame(tick);
      }
    },
    destroy() {
      stop();
    },
  };
}
