/**
 * 인스타 스토리 비율(1080x1920) 공유 이미지. 로드맵 "트리 이미지 저장/공유".
 * 공유 시트가 되면 공유, 안 되면 파일로 저장한다.
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      lines.push(line);
      line = ch.trim() ? ch : "";
    } else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}

export async function makeShareImage({
  eyebrow,
  title,
  keywords = [],
  quotes = [],
  stats = null,
}: {
  eyebrow: string;
  title: string;
  keywords?: string[];
  quotes?: string[];
  stats?: [string, number][] | null;
}) {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d")!;
  const font = (w: number, px: number) =>
    `${w} ${px}px "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif`;

  const bg = g.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, "#1f4a31");
  bg.addColorStop(1, "#0b1a10");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 90; i++) {
    g.beginPath();
    g.arc((i * 397) % 1080, (i * 211) % 1920, (i % 4) + 2, 0, 7);
    g.fill();
  }

  g.textAlign = "center";
  g.fillStyle = "#f2c14e";
  g.font = font(600, 40);
  g.fillText(eyebrow, 540, 170);
  g.fillStyle = "#fff";
  g.font = font(800, 76);
  g.fillText(title, 540, 270);

  const tri = (top: number, hw: number, bottom: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(540, top);
    g.lineTo(540 + hw, bottom);
    g.lineTo(540 - hw, bottom);
    g.fill();
  };
  g.fillStyle = "#7a4b2a";
  g.fillRect(515, 760, 50, 70);
  tri(360, 150, 560, "#2f7a4a");
  tri(450, 200, 670, "#2a6d42");
  tri(550, 250, 780, "#24603a");
  ["#d94a3d", "#f2c14e", "#4a90d9", "#e07bb5", "#f5f5f5", "#9b6ad9"].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc([500, 590, 450, 640, 540, 400][i], [500, 540, 620, 650, 700, 730][i], 20, 0, 7);
    g.fill();
  });
  g.fillStyle = "#f2c14e";
  g.font = font(400, 90);
  g.fillText("★", 540, 380);

  let y = 900;
  if (keywords.length) {
    g.font = font(700, 40);
    const pads = keywords.map((k) => g.measureText(k).width + 60);
    let x = 540 - (pads.reduce((a, b) => a + b, 0) + (pads.length - 1) * 20) / 2;
    keywords.forEach((k, i) => {
      g.fillStyle = "#f3e7cf";
      g.beginPath();
      g.roundRect(x, y - 48, pads[i], 70, 35);
      g.fill();
      g.fillStyle = "#6b4d12";
      g.fillText(k, x + pads[i] / 2, y);
      x += pads[i] + 20;
    });
    y += 90;
  }
  if (stats) {
    g.fillStyle = "rgba(255,250,240,.95)";
    g.beginPath();
    g.roundRect(120, y, 840, 300, 40);
    g.fill();
    stats.forEach(([label, value], i) => {
      const cx = 120 + 140 + i * 280;
      g.fillStyle = "#2b2620";
      g.font = font(800, 84);
      g.fillText(String(value), cx, y + 160);
      g.fillStyle = "#7a7064";
      g.font = font(500, 34);
      g.fillText(label, cx, y + 230);
    });
    y += 360;
  }
  for (const q of quotes.slice(0, 3)) {
    g.font = font(500, 40);
    const lines = wrapText(g, "“" + q + "”", 760).slice(0, 3);
    const h = 60 + lines.length * 56;
    if (y + h > 1720) break;
    g.fillStyle = "rgba(255,250,240,.95)";
    g.beginPath();
    g.roundRect(120, y, 840, h, 32);
    g.fill();
    g.fillStyle = "#2b2620";
    lines.forEach((l, i) => g.fillText(l, 540, y + 72 + i * 56));
    y += h + 28;
  }
  g.fillStyle = "rgba(255,255,255,.75)";
  g.font = font(600, 36);
  g.fillText("나무랄데 없는 사람 · 친구들이 보는 나는?", 540, 1830);

  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (!blob) return;
  const file = new File([blob], "my-christmas-tree.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "나무랄데 없는 사람" });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "my-christmas-tree.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
