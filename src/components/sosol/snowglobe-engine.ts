/**
 * 스노우볼 그리기·물리 (캔버스). React 와 상관없는 순수 로직.
 *  - 폰 기울기 → 중력 방향, 폰 흔들기 / 손가락으로 빠르게 쓸기 → 눈보라
 *  - 쪽지 탭 → onTap(item, index)
 */
export type GlobeItem = { recommend?: boolean; secret?: boolean };
export type SensorResult = true | "insecure" | "denied" | "nosensor";
export type GlobeController = {
  shake: (power?: number) => void;
  enableSensors: () => Promise<SensorResult>;
  add: (item: GlobeItem) => void;
  destroy: () => void;
};
type Body = {
  item: GlobeItem;
  i: number;
  r: number;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
};
type Flake = { x: number; y: number; vx: number; vy: number; r: number };
type PermissionApi = { requestPermission?: () => Promise<"granted" | "denied"> };

const NOTE_COLORS = ["#fffaf0", "#ffe9a8", "#ffd6df", "#d9ecff", "#e3f5d8", "#efe2ff"];
const BOX_COLORS = ["#d94a3d", "#3f8f5a", "#4a78d9", "#c0559a"];
const G = 760;

export function createSnowGlobe(
  host: HTMLElement,
  items: GlobeItem[],
  {
    sealed = false,
    onTap,
    label = "",
  }: { sealed?: boolean; onTap?: (item: GlobeItem, i: number) => void; label?: string } = {},
): GlobeController {
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.touchAction = "none";
  canvas.style.cursor = "pointer";
  canvas.style.filter = "drop-shadow(0 16px 24px rgba(0,0,0,.45))";
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    sealed
      ? `봉인된 선물 상자 ${items.length}개가 든 스노우볼`
      : `친구들의 쪽지 ${items.length}개가 든 스노우볼`,
  );
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;

  const bodies: Body[] = [];
  const snow: Flake[] = [];
  let W = 0,
    H = 0,
    cx = 0,
    cy = 0,
    R = 0,
    floorY = 0;
  let gx = 0,
    gy = 1;
  let alive = true,
    last = performance.now(),
    gotSensor = false;

  function layout() {
    W = Math.min(host.clientWidth || 320, 340);
    H = Math.round(W * 1.2);
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx = W / 2;
    R = W * 0.45;
    cy = R + 6;
    floorY = cy + R * 0.6;
  }
  layout();

  function spawn(item: GlobeItem, i: number) {
    bodies.push({
      item,
      i,
      r: 15,
      color: sealed ? BOX_COLORS[i % BOX_COLORS.length] : NOTE_COLORS[i % NOTE_COLORS.length],
      x: cx + (Math.random() - 0.5) * R * 0.9,
      y: cy - R * 0.55 + Math.random() * R * 0.35,
      vx: (Math.random() - 0.5) * 80,
      vy: 0,
      rot: (Math.random() - 0.5) * 0.8,
    });
  }
  items.forEach((it, i) => spawn(it, i));
  for (let i = 0; i < (reduce ? 40 : 140); i++) {
    const a = Math.random() * Math.PI * 2,
      d = Math.sqrt(Math.random()) * R * 0.85;
    snow.push({
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d,
      vx: 0,
      vy: 0,
      r: Math.random() * 1.8 + 0.8,
    });
  }

  function keepInside(p: { x: number; y: number; vx: number; vy: number }, rad: number) {
    if (p.y + rad > floorY) {
      p.y = floorY - rad;
      if (p.vy > 0) p.vy *= -0.25;
      p.vx *= 0.9;
    }
    const dx = p.x - cx,
      dy = p.y - cy,
      d = Math.hypot(dx, dy),
      max = R - rad - 5;
    if (d > max) {
      const nx = dx / d,
        ny = dy / d;
      p.x = cx + nx * max;
      p.y = cy + ny * max;
      const vn = p.vx * nx + p.vy * ny;
      if (vn > 0) {
        p.vx -= 1.4 * vn * nx;
        p.vy -= 1.4 * vn * ny;
      }
    }
  }
  function step(dt: number) {
    const drag = Math.pow(0.4, dt);
    for (const b of bodies) {
      b.vx = (b.vx + gx * G * dt) * drag;
      b.vy = (b.vy + gy * G * dt) * drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += (b.vx * 0.004 - b.rot * 0.8) * dt * 4;
      keepInside(b, b.r);
    }
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i],
          b = bodies[j];
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 0.01,
          min = a.r + b.r;
        if (d < min) {
          const nx = dx / d,
            ny = dy / d,
            push = (min - d) / 2;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel < 0) {
            const k = rel * 0.6;
            a.vx += k * nx;
            a.vy += k * ny;
            b.vx -= k * nx;
            b.vy -= k * ny;
          }
        }
      }
    }
    const sdrag = Math.pow(0.15, dt);
    for (const s of snow) {
      s.vx = (s.vx + gx * G * 0.07 * dt) * sdrag;
      s.vy = (s.vy + gy * G * 0.07 * dt) * sdrag;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      keepInside(s, s.r);
    }
  }
  function shake(power = 1) {
    for (const b of bodies) {
      b.vx += (Math.random() - 0.5) * 700 * power;
      b.vy -= (300 + Math.random() * 500) * power;
    }
    for (const s of snow) {
      s.vx += (Math.random() - 0.5) * 900 * power;
      s.vy -= (200 + Math.random() * 700) * power;
    }
  }

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };
  function drawTree() {
    const base = floorY - 4,
      h = R * 0.95,
      w = R * 0.62;
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 7, base - 18, 14, 20);
    for (const [t, hh, ww] of [
      [0, 0.42, 1],
      [0.28, 0.32, 0.78],
      [0.52, 0.22, 0.55],
    ]) {
      const top = base - 14 - h * (t + hh),
        bottom = base - 14 - h * t;
      ctx.fillStyle = "#2a6d42";
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx + (w * ww) / 2 + 4, bottom);
      ctx.lineTo(cx - (w * ww) / 2 - 4, bottom);
      ctx.fill();
    }
    ctx.fillStyle = "#f2c14e";
    ctx.font = `${R * 0.2}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("★", cx, base - 14 - h * 0.74 + R * 0.06);
  }
  function drawNote(b: Body) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    if (sealed) {
      ctx.fillStyle = b.color;
      roundRect(-13, -12, 26, 24, 4);
      ctx.fill();
      ctx.fillStyle = "#f2c14e";
      ctx.fillRect(-2.5, -12, 5, 24);
      ctx.fillRect(-13, -2.5, 26, 5);
      ctx.beginPath();
      ctx.ellipse(-5, -14, 5, 3, -0.5, 0, 7);
      ctx.ellipse(5, -14, 5, 3, 0.5, 0, 7);
      ctx.fill();
    } else {
      ctx.shadowColor = "rgba(0,0,0,.25)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = b.color;
      roundRect(-16, -11, 32, 22, 4);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "rgba(80,60,40,.35)";
      ctx.fillRect(-10, -4, 20, 1.6);
      ctx.fillRect(-10, 1, 14, 1.6);
      if (b.item.recommend) {
        ctx.fillStyle = "#d94a3d";
        ctx.font = "9px sans-serif";
        ctx.fillText("♥", 10, -2);
      }
      if (b.item.secret) {
        ctx.fillStyle = "#6a4bd9";
        ctx.beginPath();
        ctx.arc(11, 6, 3, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const by = cy + R * 0.86;
    ctx.fillStyle = "#7a4b2a";
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.78, by);
    ctx.lineTo(cx + R * 0.78, by);
    ctx.lineTo(cx + R * 0.92, H - 4);
    ctx.lineTo(cx - R * 0.92, H - 4);
    ctx.fill();
    ctx.fillStyle = "#5c381f";
    ctx.fillRect(cx - R * 0.92, H - 12, R * 1.84, 8);
    if (label) {
      ctx.fillStyle = "#f2c14e";
      roundRect(cx - R * 0.42, by + (H - by) * 0.3, R * 0.84, 20, 4);
      ctx.fill();
      ctx.fillStyle = "#3a2a0a";
      ctx.font =
        '600 12px "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(label, cx, by + (H - by) * 0.3 + 14.5);
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const bg = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R);
    bg.addColorStop(0, "#2c5b8a");
    bg.addColorStop(1, "#13283f");
    ctx.fillStyle = bg;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.fillStyle = "#f4f8ff";
    ctx.beginPath();
    ctx.ellipse(cx, floorY + R * 0.25, R * 1.1, R * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawTree();
    bodies.forEach(drawNote);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (const s of snow) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.86, Math.PI * 1.12, Math.PI * 1.38);
    ctx.stroke();
  }
  function frame(now: number) {
    if (!alive) return;
    if (!canvas.isConnected) return destroy();
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 손가락: 탭하면 열기, 빠르게 쓸면 흔들기
  type Pt = { x: number; y: number; t: number };
  let down: Pt | null = null,
    lastMove: Pt | null = null,
    lastShake = 0;
  const pos = (e: PointerEvent): Pt => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
  };
  canvas.addEventListener("pointerdown", (e) => {
    down = lastMove = pos(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!down || !lastMove) return;
    const p = pos(e),
      dt = (p.t - lastMove.t) / 1000 || 0.016;
    const speed = Math.hypot(p.x - lastMove.x, p.y - lastMove.y) / dt;
    if (speed > 900 && p.t - lastShake > 160) {
      shake(Math.min(1.3, speed / 2500));
      lastShake = p.t;
    }
    lastMove = p;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down) return;
    const p = pos(e),
      moved = Math.hypot(p.x - down.x, p.y - down.y);
    if (moved < 10 && p.t - down.t < 400 && onTap) {
      let hit: Body | null = null,
        best = 24;
      for (const b of bodies) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < best) {
          best = d;
          hit = b;
        }
      }
      if (hit) onTap(hit.item, hit.i);
    }
    down = null;
  });

  // 센서: 기울기 → 중력, 흔들기 → 눈보라
  let lastMag: number | null = null,
    lastSensorShake = 0;
  function onOrientation(e: DeviceOrientationEvent) {
    if (e.beta == null || e.gamma == null) return;
    gotSensor = true;
    const rad = Math.PI / 180;
    gx = Math.max(-1, Math.min(1, Math.sin(e.gamma * rad) * 1.4));
    gy = Math.max(-1, Math.min(1, Math.sin(e.beta * rad) * 1.4));
  }
  function onMotion(e: DeviceMotionEvent) {
    const a = e.accelerationIncludingGravity || e.acceleration;
    if (!a || a.x == null || a.y == null) return;
    gotSensor = true;
    const m = Math.hypot(a.x, a.y, a.z ?? 0),
      now = performance.now();
    if (lastMag != null && Math.abs(m - lastMag) > 12 && now - lastSensorShake > 250) {
      shake(Math.min(1.5, Math.abs(m - lastMag) / 18));
      lastSensorShake = now;
    }
    lastMag = m;
  }
  async function enableSensors(): Promise<SensorResult> {
    if (!window.isSecureContext) return "insecure";
    try {
      const O = (
        typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : undefined
      ) as PermissionApi | undefined;
      const M = (typeof DeviceMotionEvent !== "undefined" ? DeviceMotionEvent : undefined) as
        PermissionApi | undefined;
      if (O?.requestPermission && (await O.requestPermission()) !== "granted") return "denied";
      if (M?.requestPermission) await M.requestPermission().catch(() => undefined);
    } catch {
      return "denied";
    }
    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("devicemotion", onMotion);
    await new Promise((r) => setTimeout(r, 1000));
    return gotSensor ? true : "nosensor";
  }

  const onResize = () => {
    layout();
    bodies.forEach((b) => keepInside(b, b.r));
  };
  window.addEventListener("resize", onResize);

  function destroy() {
    alive = false;
    window.removeEventListener("deviceorientation", onOrientation);
    window.removeEventListener("devicemotion", onMotion);
    window.removeEventListener("resize", onResize);
    canvas.remove();
  }

  return {
    shake,
    enableSensors,
    add: (item) => {
      spawn(item, bodies.length);
      shake(0.4);
    },
    destroy,
  };
}
