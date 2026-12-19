/** 코드로 그린 숲 스프라이트 (픽셀 스타일). 나중에 실제 그림 파일로 바꿀 자리. */
import type Phaser from "phaser";
import type { TreeStyle } from "@/lib/mock/ai";

type PhaserModule = typeof import("phaser");

export const PLAYER_COLORS = [
  0xd95752, 0x5d8fc7, 0xce79a3, 0x9676c5, 0xd79456, 0x58a796, 0x737ec6, 0xbca455,
];
export const colorOf = (id: string) =>
  PLAYER_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PLAYER_COLORS.length];

export function makeBaseTextures(P: PhaserModule, s: Phaser.Scene) {
  const g = s.make.graphics({}, false);
  const rnd = new P.Math.RandomDataGenerator(["christmas-forest-v2"]);
  const make = (key: string, w: number, h: number, draw: () => void) => {
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  make("grass", 64, 64, () => {
    g.fillStyle(0x214b43).fillRect(0, 0, 64, 64);
    g.fillStyle(0x28564b).fillRect(0, 0, 32, 32).fillRect(32, 32, 32, 32);
    for (let i = 0; i < 19; i++) {
      const x = rnd.between(2, 61),
        y = rnd.between(2, 61);
      g.fillStyle(rnd.pick([0x356858, 0x1a403b, 0x3b6859])).fillRect(x, y, 3, 2);
      if (i % 4 === 0) g.fillStyle(0xc7dfd9).fillRect(x + 2, y + 5, 2, 2);
    }
  });
  make("path", 48, 48, () => {
    g.fillStyle(0x698078).fillRect(0, 0, 48, 48);
    g.fillStyle(0x748b81)
      .fillRect(2, 2, 20, 20)
      .fillRect(26, 2, 20, 20)
      .fillRect(2, 26, 20, 20)
      .fillRect(26, 26, 20, 20);
    g.fillStyle(0x8b9f91).fillRect(4, 4, 13, 2).fillRect(29, 28, 13, 2);
    g.fillStyle(0x526f68).fillRect(22, 0, 2, 48).fillRect(0, 22, 48, 2);
  });
  make("plaza", 48, 48, () => {
    g.fillStyle(0xc8d9d5).fillRect(0, 0, 48, 48);
    g.fillStyle(0xe4eae1).fillRect(2, 2, 44, 44);
    g.fillStyle(0xd3e1dc).fillRect(4, 4, 19, 18).fillRect(25, 25, 19, 18);
    g.fillStyle(0xa8c0b7).fillRect(0, 23, 48, 2).fillRect(23, 0, 2, 48);
    g.fillStyle(0xf7f4e6).fillRect(4, 4, 15, 2);
  });
  make("snowpile", 40, 26, () => {
    g.fillStyle(0x173d38, 0.36).fillRect(4, 20, 34, 4);
    g.fillStyle(0xc7dcd9).fillRect(4, 14, 34, 6).fillRect(9, 10, 27, 8);
    g.fillStyle(0xf3f6ed).fillRect(8, 10, 24, 5).fillRect(14, 7, 12, 4);
  });
  make("bush", 48, 32, () => {
    g.fillStyle(0x143a36).fillRect(4, 17, 40, 10).fillRect(9, 10, 31, 14);
    g.fillStyle(0x356d56).fillRect(7, 15, 14, 10).fillRect(17, 9, 17, 16).fillRect(30, 15, 11, 10);
    g.fillStyle(0x5a8a6e).fillRect(11, 15, 9, 3).fillRect(22, 10, 9, 3);
    g.fillStyle(0xe8eee5).fillRect(12, 12, 8, 3).fillRect(22, 7, 11, 4).fillRect(34, 13, 6, 3);
    g.fillStyle(0xd9635d).fillRect(14, 20, 3, 3).fillRect(34, 21, 3, 3);
  });
  make("rock", 36, 28, () => {
    g.fillStyle(0x173d38, 0.3).fillRect(3, 21, 31, 4);
    g.fillStyle(0x6e8985).fillRect(5, 13, 28, 10).fillRect(10, 7, 18, 8);
    g.fillStyle(0xa1b8ae).fillRect(8, 10, 17, 5);
    g.fillStyle(0xf0f3ea).fillRect(10, 6, 15, 4).fillRect(7, 10, 21, 3);
  });
  make("pine", 64, 82, () => {
    g.fillStyle(0x102f2d, 0.4).fillRect(8, 72, 48, 5);
    g.fillStyle(0x5d4939).fillRect(28, 62, 8, 12);
    g.fillStyle(0x153e37)
      .fillRect(25, 17, 14, 14)
      .fillRect(19, 31, 26, 16)
      .fillRect(11, 47, 42, 19);
    g.fillStyle(0x2f6b53)
      .fillRect(27, 16, 10, 10)
      .fillRect(22, 30, 20, 13)
      .fillRect(15, 46, 34, 15);
    g.fillStyle(0x4e8a66).fillRect(26, 22, 6, 4).fillRect(20, 38, 7, 4).fillRect(14, 54, 7, 4);
    g.fillStyle(0xe7eee6).fillRect(25, 15, 14, 4).fillRect(19, 29, 26, 4).fillRect(11, 45, 42, 4);
    g.fillStyle(0xb9d3ca).fillRect(17, 49, 9, 3).fillRect(38, 33, 8, 3);
  });
  make("lamp", 38, 86, () => {
    g.fillStyle(0x0d3433, 0.35).fillRect(5, 78, 30, 5);
    g.fillStyle(0x284c48).fillRect(16, 32, 6, 48).fillRect(11, 75, 16, 5);
    g.fillStyle(0x193b39).fillRect(8, 21, 22, 28).fillRect(12, 16, 14, 5).fillRect(6, 18, 26, 4);
    g.fillStyle(0xffd983, 0.2).fillRect(2, 25, 34, 24);
    g.fillStyle(0xf6d47c).fillRect(12, 25, 14, 18);
    g.fillStyle(0xffedb3).fillRect(16, 27, 6, 12);
    g.fillStyle(0xd5e8df).fillRect(9, 17, 20, 3);
    g.fillStyle(0xd65d53).fillRect(15, 46, 8, 5);
  });
  make("sign", 112, 62, () => {
    g.fillStyle(0x183b37, 0.35).fillRect(6, 55, 100, 5);
    g.fillStyle(0x5b4435).fillRect(19, 39, 8, 19).fillRect(85, 39, 8, 19);
    g.fillStyle(0x4b372f).fillRect(4, 6, 104, 39);
    g.fillStyle(0x8c5f45).fillRect(8, 9, 96, 31);
    g.fillStyle(0xae7853).fillRect(10, 11, 92, 5);
    g.fillStyle(0x5f493a).fillRect(12, 33, 88, 4);
    g.fillStyle(0xe9eee5).fillRect(7, 4, 98, 6).fillRect(17, 1, 78, 6);
    g.fillStyle(0xf3d078).fillRect(13, 22, 4, 4).fillRect(95, 22, 4, 4);
  });
  make("gift", 28, 30, () => {
    g.fillStyle(0x183b37, 0.3).fillRect(2, 26, 24, 3);
    g.fillStyle(0xb84248).fillRect(3, 10, 22, 17);
    g.fillStyle(0xe66b64).fillRect(3, 8, 22, 5);
    g.fillStyle(0xf5d37d).fillRect(12, 8, 4, 19).fillRect(3, 16, 22, 3);
    g.fillStyle(0xf5d37d).fillRect(5, 3, 7, 5).fillRect(16, 3, 7, 5);
  });
  for (const c of PLAYER_COLORS) {
    make("p_" + c, 32, 44, () => {
      g.fillStyle(0x102e2c, 0.35).fillRect(5, 40, 23, 3);
      g.fillStyle(0x263a3c).fillRect(7, 36, 7, 5).fillRect(19, 36, 7, 5);
      g.fillStyle(0x1e3435).fillRect(5, 21, 23, 17);
      g.fillStyle(c).fillRect(7, 21, 19, 15).fillRect(4, 23, 4, 11).fillRect(25, 23, 4, 11);
      g.fillStyle(0xf3d47c).fillRect(15, 24, 3, 11);
      g.fillStyle(0xe8bda0).fillRect(8, 8, 17, 15);
      g.fillStyle(0xf9d6b7).fillRect(10, 10, 13, 11);
      g.fillStyle(0x413633).fillRect(12, 16, 2, 2).fillRect(20, 16, 2, 2);
      g.fillStyle(0xd88f89).fillRect(8, 19, 3, 2).fillRect(23, 19, 3, 2);
      g.fillStyle(0xa93442).fillRect(6, 7, 23, 5).fillRect(10, 3, 16, 5).fillRect(18, 0, 9, 4);
      g.fillStyle(0xf5f5ea).fillRect(5, 10, 25, 4).fillRect(24, 0, 5, 5);
    });
  }
  make("npc", 42, 54, () => {
    g.fillStyle(0x102e2c, 0.35).fillRect(6, 49, 30, 4);
    g.fillStyle(0x643f32).fillRect(9, 35, 24, 14).fillRect(5, 38, 6, 9).fillRect(31, 38, 6, 9);
    g.fillStyle(0xd65b55).fillRect(11, 35, 20, 12);
    g.fillStyle(0xf0d47a).fillRect(20, 37, 3, 10);
    g.fillStyle(0x9a6b4d).fillRect(9, 15, 24, 22);
    g.fillStyle(0xb98561).fillRect(12, 17, 18, 17);
    g.fillStyle(0x5b4235).fillRect(8, 16, 5, 7).fillRect(29, 16, 5, 7);
    g.fillStyle(0xf4d5ae).fillRect(13, 29, 16, 7);
    g.fillStyle(0x2d302e).fillRect(15, 24, 2, 2).fillRect(25, 24, 2, 2);
    g.fillStyle(0xe65858).fillRect(19, 29, 5, 4);
    g.fillStyle(0x6d4a3a)
      .fillRect(8, 2, 3, 19)
      .fillRect(31, 2, 3, 19)
      .fillRect(3, 7, 8, 3)
      .fillRect(31, 7, 8, 3)
      .fillRect(5, 2, 3, 8)
      .fillRect(34, 2, 3, 8);
    g.fillStyle(0xe8eee5).fillRect(14, 14, 14, 4);
  });
  g.destroy();
}

const DECO_SPOTS = [
  [40, 46],
  [58, 58],
  [34, 74],
  [62, 86],
  [46, 96],
  [52, 34],
  [30, 100],
  [68, 100],
  [48, 70],
];

/** 키워드 → 숲에서 보이는 나무 모양 */
export function treeTexture(P: PhaserModule, s: Phaser.Scene, style: TreeStyle) {
  const key = `tree_${style.color}_${style.deco}`;
  if (s.textures.exists(key)) return key;
  const g = s.make.graphics({}, false);
  const dark = P.Display.Color.IntegerToColor(style.color).darken(25).color;
  const light = P.Display.Color.IntegerToColor(style.color).lighten(15).color;
  g.fillStyle(0x102e2c, 0.35).fillRect(14, 118, 70, 5);
  g.fillStyle(0x654b38).fillRect(42, 99, 12, 20);
  g.fillStyle(0x322f2b).fillRect(42, 99, 3, 20);
  for (const [x, y, w, h] of [
    [36, 24, 48, 18],
    [25, 44, 70, 23],
    [15, 67, 90, 27],
    [8, 91, 104, 16],
  ]) {
    g.fillStyle(dark).fillRect(x, y + 3, w, h);
    g.fillStyle(style.color).fillRect(x + 3, y, w - 6, h);
    g.fillStyle(light).fillRect(x + 6, y + 5, Math.max(8, w * 0.25), 4);
    g.fillStyle(0xe7f1ec).fillRect(x + 3, y, w - 6, 5);
    g.fillStyle(0xb9d7cb).fillRect(x + 6, y + 5, Math.max(10, w * 0.3), 3);
  }
  g.fillStyle(dark).fillRect(41, 15, 14, 12);
  g.fillStyle(style.color).fillRect(44, 12, 8, 11);
  g.fillStyle(0xf5d37d).fillRect(46, 3, 4, 17).fillRect(41, 8, 14, 5);
  if (style.deco === "lights")
    DECO_SPOTS.forEach(([x, y], i) => {
      g.fillStyle(0xf7d787, 0.3).fillRect(x - 4, y - 4, 9, 9);
      g.fillStyle(i % 2 ? 0xf4e9ae : 0xffaa72).fillRect(x, y, 4, 4);
    });
  if (style.deco === "sparkle")
    DECO_SPOTS.forEach(([x, y], i) => {
      g.fillStyle(i % 2 ? 0xffffff : 0xf2c86e)
        .fillRect(x + 1, y - 3, 2, 9)
        .fillRect(x - 2, y, 8, 2);
    });
  if (style.deco === "fruit")
    DECO_SPOTS.forEach(([x, y], i) => {
      g.fillStyle([0xd85d59, 0xf2bb6b, 0xd98eac][i % 3]).fillRect(x - 2, y - 2, 6, 6);
      g.fillStyle(0xffffff).fillRect(x - 1, y - 2, 2, 2);
    });
  if (style.deco === "ribbon")
    g.fillStyle(0xe17769).fillRect(28, 50, 42, 4).fillRect(21, 78, 55, 4).fillRect(16, 99, 65, 4);
  if (style.deco === "snow")
    g.fillStyle(0xffffff).fillRect(30, 46, 24, 3).fillRect(22, 70, 31, 3).fillRect(17, 94, 38, 3);
  g.generateTexture(key, 96, 128);
  g.destroy();
  return key;
}
