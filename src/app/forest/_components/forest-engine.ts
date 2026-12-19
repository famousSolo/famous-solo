/**
 * 숲 게임 엔진 (Phaser). 맵·캐릭터·루돌프 이동·조이스틱만 맡고, 화면(카드·시트·목록)은 React 가 맡는다.
 * 둘은 아래 Callbacks / Controller 로만 주고받는다.
 *
 * 조작: 짧게 탭 → 그 위치로 걷기 / 누른 채 움직이기 → 그 자리에 조이스틱 / PC 는 방향키·WASD, 스페이스·E 로 보기
 * 나무에 다가가면 "보기" 말풍선만 뜨고, 눌러야 카드가 열린다.
 */
import type Phaser from "phaser";
import { MAP_H as H, MAP_W as W, type ForestTree } from "../data";
import { colorOf, makeBaseTextures, treeTexture } from "./textures";

type PhaserModule = typeof import("phaser");

export type EngineCallbacks = {
  openTree: (treeId: string) => void;
  openGuide: () => void;
  closeSheets: () => void;
  /** 지금 열려 있는 시트: 카드면 tree id, 루돌프면 "guide" */
  openSheet: () => { kind: "card"; treeId: string } | { kind: "guide"; pinned: boolean } | null;
  /** 지도를 누르면 닫을 것(필터·이모지)이 열려 있으면 닫고 true */
  dismissOverlays: () => boolean;
  tourChanged: (t: { text: string; canNext: boolean } | null) => void;
  /** 맵이 다 그려졌을 때 (필터 불 켜기 등을 처음 적용) */
  onReady: () => void;
};

export type EngineController = {
  startTour: (treeIds: string[], idx: number) => void;
  nextTour: () => void;
  stopTour: (msg?: string) => void;
  /** null 이면 모두 보통, Set 이면 그 나무만 불 켜기 */
  setLit: (lit: Set<string> | null) => void;
  markStarred: (treeId: string) => void;
  emote: (emoji: string) => void;
  destroy: () => void;
};

type TreeObj = {
  t: ForestTree;
  img: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  star: Phaser.GameObjects.Text;
  glow: Phaser.GameObjects.Arc;
  mm: Phaser.GameObjects.Arc;
};
type Remote = {
  spr: Phaser.GameObjects.Image;
  lbl: Phaser.GameObjects.Text;
  x: number;
  y: number;
  tx: number;
  ty: number;
};
type Pt = { x: number; y: number };

const FONT =
  '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const RUDOLF_HOME = { x: W / 2, y: H / 2 - 40 };
const MM_W = 82,
  MM_H = 68;
const JOY_MAX = 46;
// 개발 중에만 보이는 가짜 산책자. 배포에서는 가짜 사람을 보여주지 않는다
// TODO: Supabase Realtime Presence 로 실제 접속자 위치 보여주기
const BOTS = process.env.NODE_ENV === "production" ? [] : ["산타지망생", "캐롤중독", "눈오리"];

export function startForest(
  P: PhaserModule,
  host: HTMLElement,
  joyEl: HTMLElement,
  knobEl: HTMLElement,
  data: { me: { id: string; nickname: string }; trees: ForestTree[] },
  cb: EngineCallbacks,
): EngineController {
  const trees = data.trees;
  const treeObjs = new Map<string, TreeObj>();
  const remotes = new Map<string, Remote>();
  const obstacles: Phaser.GameObjects.Zone[] = [];
  const joy = { x: 0, y: 0 };
  let drag: {
    id: number;
    sx: number;
    sy: number;
    cx: number;
    cy: number;
    over: boolean;
    active: boolean;
  } | null = null;
  let scene: Phaser.Scene;
  let minimap: Phaser.Cameras.Scene2D.Camera;
  let player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  let myLabel: Phaser.GameObjects.Text, meDot: Phaser.GameObjects.Arc;
  let npc: Phaser.GameObjects.Image,
    rdot: Phaser.GameObjects.Arc,
    rudolfLabel: Phaser.GameObjects.Text,
    rudolfSay: Phaser.GameObjects.Text,
    prompt: Phaser.GameObjects.Text;
  let collider: Phaser.Physics.Arcade.Collider;
  let cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  let keys: Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
  let target: Pt | null = null;
  let pending: { type: "tree"; id: string } | { type: "npc" } | null = null;
  let nearest: TreeObj | null = null,
    nearGuide = false;
  const rudolf = { ...RUDOLF_HOME };
  let rudolfTarget = { ...RUDOLF_HOME };
  let tour: { ids: string[]; idx: number; arrived: boolean } | null = null;
  let sayTimer: ReturnType<typeof setTimeout> | undefined;
  let ready = false;

  const say = (text: string, ms = 2600) => {
    if (!rudolfSay) return;
    rudolfSay.setText(text).setVisible(true);
    clearTimeout(sayTimer);
    if (ms) sayTimer = setTimeout(() => rudolfSay?.setVisible(false), ms);
  };
  const label = (text: string, x: number, y: number, color = "#fff") => {
    const t = scene.add
      .text(x, y, text, {
        fontSize: "14px",
        color,
        fontStyle: "bold",
        stroke: "#0b1a10",
        strokeThickness: 4,
        fontFamily: FONT,
        resolution: Math.min(window.devicePixelRatio || 1, 3),
      })
      .setOrigin(0.5)
      .setDepth(100000);
    minimap.ignore(t);
    return t;
  };
  const treeById = (id: string) => trees.find((t) => t.treeId === id);

  function tapTree(t: ForestTree) {
    if (nearest?.t === t) return cb.openTree(t.treeId);
    cb.closeSheets();
    target = { x: t.x, y: t.y + 40 };
    pending = { type: "tree", id: t.treeId };
  }
  function tapNpc() {
    if (nearGuide) return cb.openGuide();
    cb.closeSheets();
    target = { x: rudolf.x, y: rudolf.y + 40 };
    pending = { type: "npc" };
  }
  function activateNearby() {
    if (nearest) cb.openTree(nearest.t.treeId);
    else if (nearGuide) cb.openGuide();
  }

  function goTour() {
    if (!tour) return;
    const t = treeById(tour.ids[tour.idx]);
    if (!t) return stopTour();
    tour.arrived = false;
    rudolfTarget = { x: t.x + 46, y: t.y + 40 };
    collider.active = false; // 따라가는 동안은 나무에 안 걸리게
    target = null;
    pending = null;
    cb.tourChanged({
      text: `🦌 ${t.nickname} 나무로 가는 중 (${tour.idx + 1}/${tour.ids.length})`,
      canNext: false,
    });
    say("따라오세요!");
  }
  function arriveTour() {
    if (!tour) return;
    const t = treeById(tour.ids[tour.idx])!;
    tour.arrived = true;
    collider.active = true;
    player.setVelocity(0, 0);
    const more = tour.idx < tour.ids.length - 1;
    cb.tourChanged({
      text: `🦌 도착! ${t.nickname} (${tour.idx + 1}/${tour.ids.length})`,
      canNext: more,
    });
    say(more ? "여기예요! 다 보면 다음으로 가요" : "마지막 나무예요!");
    cb.openTree(t.treeId);
  }
  function stopTour(msg?: string) {
    tour = null;
    if (collider) collider.active = true;
    cb.tourChanged(null);
    rudolfTarget = { ...RUDOLF_HOME };
    if (msg) say(msg);
  }

  function create(s: Phaser.Scene) {
    scene = s;
    makeBaseTextures(P, scene);
    scene.physics.world.setBounds(0, 0, W, H);
    scene.add.tileSprite(0, 0, W, H, "grass").setOrigin(0).setDepth(-10000);
    // 십자 길 + 입구 광장
    scene.add.tileSprite(W / 2, H / 2, 104, H, "path").setDepth(-9990);
    scene.add.tileSprite(W / 2, H / 2, W, 104, "path").setDepth(-9990);
    scene.add.tileSprite(W / 2, H / 2, 368, 272, "plaza").setDepth(-9980);
    const border = scene.add.graphics().setDepth(-9970);
    border.lineStyle(8, 0x315f56).strokeRect(W / 2 - 190, H / 2 - 142, 380, 284);
    border.lineStyle(3, 0xe7f1e8).strokeRect(W / 2 - 185, H / 2 - 137, 370, 274);

    minimap = scene.cameras.add(0, 0, MM_W, MM_H).setBackgroundColor(0x163c37).setName("minimap");
    const placeMinimap = () => {
      minimap.setViewport(scene.scale.width - MM_W - 10, 10, MM_W, MM_H);
      minimap.setZoom(Math.min(MM_W / W, MM_H / H)).centerOn(W / 2, H / 2);
    };
    placeMinimap();
    scene.scale.on("resize", placeMinimap);

    const rnd = new P.Math.RandomDataGenerator(["forest-deco-v2"]);
    for (let i = 0; i < 160; i++) {
      const x = rnd.between(35, W - 35),
        y = rnd.between(35, H - 35);
      if (Math.abs(x - W / 2) < 225 && Math.abs(y - H / 2) < 185) continue;
      if (Math.abs(x - W / 2) < 65 || Math.abs(y - H / 2) < 65) continue;
      const kind = i % 3 === 0 ? "pine" : rnd.pick(["snowpile", "bush", "rock"]);
      scene.add.image(x, y, kind).setDepth(y - 2);
    }
    for (let x = 0; x <= W; x += 72)
      for (const y of [38, H - 12]) scene.add.image(x, y, "pine").setDepth(y);
    for (const [dx, dy] of [
      [-164, -108],
      [164, -108],
      [-164, 108],
      [164, 108],
    ])
      scene.add.image(W / 2 + dx, H / 2 + dy, "lamp").setDepth(H / 2 + dy);
    for (const [dx, dy] of [
      [-111, 73],
      [111, 73],
    ])
      scene.add.image(W / 2 + dx, H / 2 + dy, "gift").setDepth(H / 2 + dy);
    scene.add.image(W / 2, H / 2 - 175, "sign").setDepth(H / 2 - 175);
    const signText = scene.add
      .text(W / 2, H / 2 - 190, "나무랄데 없는 사람", {
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fff4d1",
        fontFamily: FONT,
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(H / 2 - 173);
    minimap.ignore(signText);

    for (const t of trees) {
      const img = scene.add
        .image(t.x, t.y, treeTexture(P, scene, t.style))
        .setOrigin(0.5, 0.9)
        .setDepth(t.y)
        .setInteractive({ useHandCursor: true });
      img.on("pointerup", () => {
        if (!drag?.active) tapTree(t);
      });
      const zone = scene.add.zone(t.x, t.y - 4, 26, 14);
      scene.physics.add.existing(zone, true);
      obstacles.push(zone);
      const name = label(
        t.nickname + (t.mine ? " (나)" : ""),
        t.x,
        t.y - 126,
        t.mine ? "#f2c14e" : "#fff",
      );
      const star = scene.add
        .text(t.x, t.y - 106, "⭐", { fontSize: "20px" })
        .setOrigin(0.5)
        .setDepth(100000)
        .setVisible(t.starred);
      minimap.ignore(star);
      const glow = scene.add
        .circle(t.x, t.y - 50, 64, 0xffe08a, 0.22)
        .setDepth(t.y - 1)
        .setVisible(false);
      minimap.ignore(glow);
      scene.tweens.add({ targets: glow, alpha: 0.08, duration: 900, yoyo: true, repeat: -1 });
      const mm = scene.add.circle(t.x, t.y - 50, 55, 0xffd54a).setVisible(false); // 미니맵 전용
      scene.cameras.main.ignore(mm);
      treeObjs.set(t.treeId, { t, img, name, star, glow, mm });
    }

    // AI 루돌프 (입구 = 맵 가운데)
    npc = scene.add
      .image(rudolf.x, rudolf.y, "npc")
      .setDepth(rudolf.y)
      .setScale(1.25)
      .setInteractive({ useHandCursor: true });
    npc.on("pointerup", () => {
      if (!drag?.active) tapNpc();
    });
    rudolfLabel = label("AI 루돌프 🦌", rudolf.x, rudolf.y - 44, "#ffb4a8");
    rudolfSay = scene.add
      .text(rudolf.x, rudolf.y - 64, "", {
        fontSize: "14px",
        color: "#2b2620",
        backgroundColor: "#fffaf0",
        padding: { x: 10, y: 6 },
        fontFamily: FONT,
        resolution: Math.min(window.devicePixelRatio || 1, 3),
      })
      .setOrigin(0.5, 1)
      .setDepth(100003)
      .setVisible(false);
    minimap.ignore(rudolfSay);
    rdot = scene.add.circle(rudolf.x, rudolf.y, 45, 0xd94a3d);
    scene.cameras.main.ignore(rdot);

    // 가까이 가면 뜨는 "보기" 말풍선
    prompt = scene.add
      .text(0, 0, "", {
        fontSize: "15px",
        fontStyle: "bold",
        color: "#2b2620",
        backgroundColor: "#fffaf0",
        padding: { x: 12, y: 8 },
        fontFamily: FONT,
        resolution: Math.min(window.devicePixelRatio || 1, 3),
      })
      .setOrigin(0.5, 1)
      .setDepth(100002)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    minimap.ignore(prompt);
    prompt.on("pointerup", () => {
      if (!drag?.active) activateNearby();
    });

    // 스폰은 항상 맵 가운데, 루돌프 바로 앞
    const sx = W / 2,
      sy = H / 2 + 35;
    player = scene.physics.add
      .sprite(sx, sy, "p_" + colorOf(data.me.id))
      .setCollideWorldBounds(true);
    player.body.setSize(18, 10).setOffset(7, 30);
    collider = scene.physics.add.collider(player, obstacles);
    myLabel = label(data.me.nickname, sx, sy - 32, "#f2c14e");
    meDot = scene.add.circle(sx, sy, 45, 0xffffff);
    scene.cameras.main.ignore(meDot);
    scene.cameras.main.setBounds(0, 0, W, H).startFollow(player, true, 0.12, 0.12);

    const kb = scene.input.keyboard!;
    cursors = kb.createCursorKeys();
    keys = kb.addKeys("W,A,S,D", false) as typeof keys;
    kb.clearCaptures(); // HTML 입력창에서 스페이스·방향키 입력 가능하게
    kb.on("keydown", (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "")) return;
      if (e.code === "Space" || e.code === "KeyE") activateNearby();
      if (e.code === "Escape") cb.closeSheets();
    });

    // 짧게 탭 → 그 위치로 걷기 / 누른 채 움직이기 → 그 자리에 조이스틱
    scene.input.on("pointerdown", (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (cb.dismissOverlays()) return;
      const rect = scene.game.canvas.getBoundingClientRect();
      drag = {
        id: p.id,
        sx: p.x,
        sy: p.y,
        cx: rect.left + p.x,
        cy: rect.top + p.y,
        over: over.length > 0,
        active: false,
      };
    });
    scene.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!drag || p.id !== drag.id || !p.isDown) return;
      const dx = p.x - drag.sx,
        dy = p.y - drag.sy,
        d = Math.hypot(dx, dy);
      if (!drag.active && d > 12) {
        drag.active = true;
        joyEl.style.left = drag.cx + "px";
        joyEl.style.top = drag.cy + "px";
        knobEl.style.transform = "";
        joyEl.hidden = false;
        target = null;
        pending = null;
        if (cb.openSheet()) cb.closeSheets();
      }
      if (drag.active) {
        const k = Math.min(d, JOY_MAX) / (d || 1);
        knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        joy.x = (dx * k) / JOY_MAX;
        joy.y = (dy * k) / JOY_MAX;
      }
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (!drag || p.id !== drag.id) return;
      if (drag.active) {
        joyEl.hidden = true;
        joy.x = joy.y = 0;
      } else if (!drag.over) {
        if (cb.openSheet()) cb.closeSheets();
        else {
          target = { x: p.worldX, y: p.worldY };
          pending = null;
        }
      }
      drag = null;
    };
    scene.input.on("pointerup", release);
    scene.input.on("pointerupoutside", release);

    // 다른 사람 (가짜 봇)
    BOTS.forEach((nickname, i) => {
      const x = W / 2 + (i - 1) * 300,
        y = H / 2 + 260;
      const spr = scene.add.image(x, y, "p_" + colorOf("bot" + i)).setDepth(y);
      remotes.set("bot" + i, {
        spr,
        lbl: label(nickname, x, y - 32, "#cde8ff"),
        x,
        y,
        tx: x,
        ty: y,
      });
    });
    scene.time.addEvent({
      delay: 120,
      loop: true,
      callback: () => {
        remotes.forEach((r, id) => {
          if (Math.hypot(r.tx - r.x, r.ty - r.y) < 10) {
            r.tx = Math.max(100, Math.min(W - 100, r.x + (Math.random() - 0.5) * 500));
            r.ty = Math.max(100, Math.min(H - 100, r.y + (Math.random() - 0.5) * 400));
          }
          const dx = r.tx - r.x,
            dy = r.ty - r.y,
            d = Math.hypot(dx, dy) || 1;
          r.x += (dx / d) * Math.min(d, 18);
          r.y += (dy / d) * Math.min(d, 18);
          if (Math.random() < 0.004)
            bubble(r.spr.x, r.spr.y, ["👋", "❤️", "😂", "🎄"][Math.floor(Math.random() * 4)]);
          void id;
        });
      },
    });

    ready = true;
    cb.onReady();
    setTimeout(() => say("어서 와요! 어떤 사람을 찾아드릴까요?", 4000), 600);
  }

  function bubble(x: number, y: number, text: string) {
    const b = scene.add
      .text(x, y - 50, text, { fontSize: "28px" })
      .setOrigin(0.5)
      .setDepth(100001);
    minimap.ignore(b);
    scene.tweens.add({
      targets: b,
      y: y - 84,
      alpha: 0,
      duration: 1400,
      onComplete: () => b.destroy(),
    });
  }

  function update() {
    if (!ready) return;
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "");
    let vx = joy.x,
      vy = joy.y;
    if (!typing && !vx && !vy) {
      if (cursors.left.isDown || keys.A.isDown) vx = -1;
      else if (cursors.right.isDown || keys.D.isDown) vx = 1;
      if (cursors.up.isDown || keys.W.isDown) vy = -1;
      else if (cursors.down.isDown || keys.S.isDown) vy = 1;
    }
    if ((vx || vy) && tour && !tour.arrived) stopTour("여기서 멈출게요!"); // 직접 움직이면 안내 중단
    if (vx || vy) target = null;
    else if (tour && !tour.arrived) {
      const dx = rudolf.x - 30 - player.x,
        dy = rudolf.y + 20 - player.y,
        d = Math.hypot(dx, dy);
      if (d > 24) {
        vx = dx / d;
        vy = dy / d;
      }
    } else if (target) {
      const dx = target.x - player.x,
        dy = target.y - player.y,
        d = Math.hypot(dx, dy);
      if (d < 6) target = null;
      else {
        vx = dx / d;
        vy = dy / d;
      }
    }
    const len = Math.max(1, Math.hypot(vx, vy));
    player.setVelocity((vx / len) * 230, (vy / len) * 230);
    if (Math.abs(vx) > 0.1) player.setFlipX(vx < 0);
    const b = player.body.blocked;
    if (target && (b.left || b.right || b.up || b.down)) target = null;
    player.setDepth(player.y);
    myLabel.setPosition(player.x, player.y - 32);
    meDot.setPosition(player.x, player.y);

    // 루돌프 이동
    const dt = scene.game.loop.delta / 1000;
    const rdx = rudolfTarget.x - rudolf.x,
      rdy = rudolfTarget.y - rudolf.y,
      rdist = Math.hypot(rdx, rdy);
    const sp = tour && !tour.arrived ? 200 : 140;
    if (rdist > 4) {
      rudolf.x += (rdx / rdist) * Math.min(rdist, sp * dt);
      rudolf.y += (rdy / rdist) * Math.min(rdist, sp * dt);
      if (Math.abs(rdx) > 2) npc.setFlipX(rdx < 0);
    }
    const moving = rdist > 4;
    npc
      .setPosition(
        rudolf.x,
        rudolf.y +
          (moving
            ? Math.abs(Math.sin(scene.time.now / 90)) * -4
            : Math.sin(scene.time.now / 400) * 2),
      )
      .setDepth(rudolf.y);
    rudolfLabel.setPosition(rudolf.x, rudolf.y - 44);
    rudolfSay.setPosition(rudolf.x, rudolf.y - 62);
    rdot.setPosition(rudolf.x, rudolf.y);
    if (tour && !tour.arrived && !moving) {
      const t = treeById(tour.ids[tour.idx]);
      if (t && Math.hypot(player.x - t.x, player.y - t.y) < 95) arriveTour();
    }

    remotes.forEach((r) => {
      r.spr.x += (r.x - r.spr.x) * 0.2;
      r.spr.y += (r.y - r.spr.y) * 0.2;
      r.spr.setDepth(r.spr.y);
      r.lbl.setPosition(r.spr.x, r.spr.y - 32);
    });

    // 루돌프가 나무보다 가까우면 루돌프 우선
    const rd = Math.hypot(player.x - rudolf.x, player.y - rudolf.y);
    let best = null as TreeObj | null;
    let bd = Math.min(95, tour ? 95 : rd);
    treeObjs.forEach((o) => {
      const d = Math.hypot(player.x - o.t.x, player.y - o.t.y);
      if (d < bd) {
        bd = d;
        best = o;
      }
    });
    const open = cb.openSheet();
    if (best !== nearest) {
      nearest = best;
      if (open?.kind === "card" && (!nearest || nearest.t.treeId !== open.treeId)) cb.closeSheets(); // 멀어지면 닫기
    }
    const g = !nearest && !tour && rd < 90;
    if (g !== nearGuide) {
      nearGuide = g;
      if (!g && open?.kind === "guide" && !open.pinned) cb.closeSheets();
    }
    // 탭해서 걸어가던 대상에 도착하면 자동으로 열기
    if (pending) {
      const nt = nearest as TreeObj | null;
      if (pending.type === "tree" && nt?.t.treeId === pending.id) {
        cb.openTree(nt.t.treeId);
        pending = null;
      } else if (pending.type === "npc" && nearGuide) {
        cb.openGuide();
        pending = null;
      } else if (!target) pending = null;
    }
    // "보기" 말풍선
    const nt = nearest as TreeObj | null;
    const focus = nt
      ? { x: nt.t.x, y: nt.t.y - 142, text: nt.t.mine ? "👀 내 나무 보기" : "👀 롤링페이퍼 보기" }
      : nearGuide
        ? { x: rudolf.x, y: rudolf.y - 84, text: "💬 AI 루돌프에게 물어보기" }
        : null;
    const show = !!focus && !cb.openSheet() && !(tour && !tour.arrived);
    prompt.setVisible(show);
    if (show && nearGuide && !nt) rudolfSay.setVisible(false);
    if (show && focus) {
      if (prompt.text !== focus.text) prompt.setText(focus.text);
      prompt.setPosition(focus.x, focus.y + Math.sin(scene.time.now / 180) * 3);
    }
  }

  const game = new P.Game({
    type: P.AUTO,
    parent: host,
    backgroundColor: "#214b43",
    scale: { mode: P.Scale.RESIZE, width: "100%", height: "100%" },
    render: { pixelArt: true, antialias: false, roundPixels: true },
    physics: { default: "arcade" },
    scene: {
      create(this: Phaser.Scene) {
        create(this);
      },
      update,
    },
  });

  return {
    startTour(ids, idx) {
      if (!ids.length || !ready) return;
      cb.closeSheets();
      // 루돌프가 멀리 있으면 내 옆으로 짠
      if (Math.hypot(player.x - rudolf.x, player.y - rudolf.y) > 160) {
        rudolf.x = player.x + 40;
        rudolf.y = player.y - 30;
        say("짠! 🦌");
      }
      tour = { ids, idx, arrived: false };
      goTour();
    },
    nextTour() {
      if (tour && tour.idx < tour.ids.length - 1) {
        tour.idx++;
        goTour();
      }
    },
    stopTour,
    setLit(lit) {
      treeObjs.forEach((o) => {
        const on = !lit || o.t.mine || lit.has(o.t.treeId);
        o.img.setAlpha(lit && !on ? 0.3 : 1);
        o.name.setAlpha(lit && !on ? 0.35 : 1);
        o.glow.setVisible(!!lit && on && !o.t.mine);
        o.mm.setVisible(!!lit && on && !o.t.mine);
      });
    },
    markStarred(treeId) {
      treeObjs.get(treeId)?.star.setVisible(true);
    },
    emote(emoji) {
      if (ready) bubble(player.x, player.y, emoji);
    },
    destroy() {
      clearTimeout(sayTimer);
      game.destroy(true);
    },
  };
}
