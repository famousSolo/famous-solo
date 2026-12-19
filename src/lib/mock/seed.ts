/**
 * 가짜 사용자·데이터 만들기 (카카오 로그인·DB 연동 전 개발용).
 * 실제 DB에서는 AGENTS.md "테스트 데이터"처럼 Studio로 넣는다.
 */
import { QUESTIONS, type QuestionKey } from "@/lib/questions";
import { extractKeywords } from "./ai";
import { db, nowIso, save, slugOf, uid, type AgeBand, type Gender, type SeekingGender } from "./db";

const NAMES = [
  "눈사람",
  "루돌프코",
  "진저쿠키",
  "호두까기",
  "겨울잠곰",
  "귤까는중",
  "붕어빵",
  "털장갑",
  "별똥별",
  "코코아",
  "양말요정",
  "솔방울",
];
const ANSWERS = [
  "진짜 다정해요. 친구 생일을 절대 안 까먹어요",
  "말 한마디로 단톡방을 터뜨리는 개그 장인",
  "자취방에서 해준 김치찌개가 식당보다 맛있었음",
  "겉으론 차분한데 노래방 가면 텐션 폭발",
  "약속 시간 한 번도 안 늦는 성실함의 아이콘",
  "힘들 때 옆에 있으면 든든한 친구",
  "패션 센스가 좋아서 옷 고를 때 항상 물어봐요",
  "주말마다 등산, 캠핑, 여행 다니는 취미부자",
  "배려심이 넘쳐서 같이 있으면 편해요",
  "웃음소리가 커서 같이 있으면 덩달아 웃게 됨",
  "베이킹을 잘해서 크리스마스마다 쿠키 구워줌",
  "조용히 챙겨주는 따뜻한 사람. 강력 추천합니다",
  "고양이 두 마리랑 사는 집사인데 고양이 얘기만 나오면 눈이 반짝여요",
  "보드게임 하면 무조건 이기는 전략가",
];
const AGES: AgeBand[] = ["20-24", "25-29", "30-34", "35-39"];
const REGIONS = ["서울", "경기", "인천", "부산", "대구", "대전", "광주"];
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

function addOrnament(treeId: string, authorId: string) {
  const d = db();
  d.ornaments.push({
    id: uid(),
    tree_id: treeId,
    author_id: authorId,
    author_nickname: d.profiles.find((p) => p.id === authorId)?.nickname ?? "친구",
    question_key: pick(QUESTIONS).key as QuestionKey,
    answer: pick(ANSWERS),
    cupid_stamp: Math.random() < 0.5,
    is_secret: Math.random() < 0.2,
    moderation_status: "approved",
    created_at: nowIso(),
  });
}

/** 숲에 가짜 나무 12그루 */
function seedForest() {
  const d = db();
  if (d.profiles.some((p) => p.fake)) return;
  const fakes = NAMES.map((nickname) => {
    const p = { id: uid(), nickname, fake: true };
    d.profiles.push(p);
    d.trees.push({ id: uid(), owner_id: p.id, slug: slugOf() });
    d.user_verifications.push({
      user_id: p.id,
      is_adult: true,
      gender: pick<Gender>(["male", "female"]),
    });
    return p;
  });
  for (const p of fakes) {
    const tree = d.trees.find((t) => t.owner_id === p.id)!;
    shuffle(fakes.filter((f) => f.id !== p.id))
      .slice(0, 4)
      .forEach((f) => addOrnament(tree.id, f.id));
    const orns = d.ornaments.filter((o) => o.tree_id === tree.id);
    d.planted_trees.push({
      tree_id: tree.id,
      age_band: pick(AGES),
      region: pick(REGIONS),
      seeking_gender: pick<SeekingGender>(["male", "female", "any"]),
      keywords: extractKeywords(orns.map((o) => o.answer)),
      planted_at: nowIso(),
    });
    orns
      .filter((o) => !o.is_secret)
      .slice(0, 3)
      .forEach((o) => d.forest_ornaments.push({ tree_id: tree.id, ornament_id: o.id }));
  }
}

/** 가짜 카카오 로그인: 처음이면 트리 + 친구 글 4개 + 나에게 별을 단 가짜 유저 2명 */
export function mockKakaoLogin(nickname = "지민") {
  const d = db();
  seedForest();
  let me = d.profiles.find((p) => p.nickname === nickname && !p.fake);
  if (!me) {
    me = { id: uid(), nickname };
    d.profiles.push(me);
    const tree = { id: uid(), owner_id: me.id, slug: slugOf() };
    d.trees.push(tree);
    const fakes = d.profiles.filter((p) => p.fake);
    shuffle(fakes)
      .slice(0, 4)
      .forEach((f) => addOrnament(tree.id, f.id));
    // 가짜 유저 2명이 미리 나에게 별을 달아둠 → 숲에서 내가 별을 달면 바로 매칭
    shuffle(fakes)
      .slice(0, 2)
      .forEach((f) => d.stars.push({ from_user: f.id, to_tree: tree.id, created_at: nowIso() }));
  }
  d.session = me.id;
  save();
  return me;
}

/** 가짜 익명 로그인 (롤링페이퍼 쓰는 친구) */
export function mockAnonLogin() {
  const d = db();
  if (!d.anon_session) {
    const p = { id: uid(), nickname: "익명 친구" };
    d.profiles.push(p);
    d.anon_session = p.id;
    save();
  }
  return d.anon_session;
}
