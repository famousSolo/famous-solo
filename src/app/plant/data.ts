/**
 * /plant (트리 심기) 데이터. 지금은 가짜 DB(@/lib/mock), DB 연동 때 이 파일 안만 바꾸면 된다.
 *
 * TODO(DB) 바꿀 때 참고:
 *  - 본인인증:   user_verifications (서버 전용, secret key). 화면은 결과만 읽는다 → 실제 본인인증 연동 필요
 *  - 고를 글:    ornaments (RLS: 개봉 후 approved 만). 비밀 오너먼트는 숲에 걸 수 없다
 *  - 심기:       planted_trees insert (RLS: 숲 열린 동안, 성인, approved 3개 이상)
 *  - 걸 글:      forest_ornaments 를 지우고 다시 insert
 *  - keywords:   서버 AI 가 채운다 (지금은 화면에서 임시 계산)
 */
import { MIN_ORNAMENTS_TO_PLANT, QUESTIONS } from "@/lib/questions";
import { extractKeywords } from "@/lib/mock/ai";
import {
  db,
  delay,
  nowIso,
  save,
  type AgeBand,
  type Gender,
  type SeekingGender,
} from "@/lib/mock/db";
import { currentPhase } from "@/lib/mock/state";

export const AGE_BANDS: { value: AgeBand; label: string }[] = [
  { value: "20-24", label: "20~24세" },
  { value: "25-29", label: "25~29세" },
  { value: "30-34", label: "30~34세" },
  { value: "35-39", label: "35~39세" },
  { value: "40+", label: "40세 이상" },
];
export const REGIONS = [
  "서울",
  "경기",
  "인천",
  "부산",
  "대구",
  "대전",
  "광주",
  "울산",
  "세종",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
];
export const SEEKING: { value: SeekingGender; label: string }[] = [
  { value: "female", label: "여성" },
  { value: "male", label: "남성" },
  { value: "any", label: "상관없음" },
];

export type PlantData = {
  phase: ReturnType<typeof currentPhase>;
  verified: { isAdult: boolean; gender: Gender } | null;
  ornaments: { id: string; question: string; answer: string; isSecret: boolean }[];
  current: { ageBand: AgeBand; region: string; seeking: SeekingGender; picked: string[] } | null;
};

export async function getPlantData(): Promise<PlantData> {
  await delay();
  const d = db();
  const tree = d.trees.find((t) => t.owner_id === d.session);
  const v = d.user_verifications.find((x) => x.user_id === d.session);
  const p = tree ? d.planted_trees.find((x) => x.tree_id === tree.id) : undefined;
  return {
    phase: currentPhase(),
    verified: v ? { isAdult: v.is_adult, gender: v.gender } : null,
    ornaments: tree
      ? d.ornaments
          .filter((o) => o.tree_id === tree.id && o.moderation_status === "approved")
          .map((o) => ({
            id: o.id,
            question: QUESTIONS.find((q) => q.key === o.question_key)?.text ?? "",
            answer: o.answer,
            isSecret: o.is_secret,
          }))
      : [],
    current: p
      ? {
          ageBand: p.age_band,
          region: p.region,
          seeking: p.seeking_gender,
          picked: d.forest_ornaments
            .filter((f) => f.tree_id === p.tree_id)
            .map((f) => f.ornament_id),
        }
      : null,
  };
}

/** TODO(DB): 실제 본인인증(PASS 등) 결과를 서버가 user_verifications 에 저장 */
export async function mockVerify(gender: Gender) {
  await delay();
  const d = db();
  d.user_verifications = d.user_verifications.filter((v) => v.user_id !== d.session);
  d.user_verifications.push({ user_id: d.session!, is_adult: true, gender });
  save();
}

export async function plantTree(input: {
  ageBand: AgeBand;
  region: string;
  seeking: SeekingGender;
  picked: string[];
}) {
  await delay();
  const d = db();
  const tree = d.trees.find((t) => t.owner_id === d.session);
  if (!tree) throw new Error("트리가 없어요");
  const approved = d.ornaments.filter(
    (o) => o.tree_id === tree.id && o.moderation_status === "approved",
  );
  if (approved.length < MIN_ORNAMENTS_TO_PLANT)
    throw new Error(`롤링페이퍼가 ${MIN_ORNAMENTS_TO_PLANT}개 이상 있어야 심을 수 있어요`);
  const picked = input.picked.filter((id) => approved.some((o) => o.id === id && !o.is_secret));
  if (!picked.length) throw new Error("숲에 걸 글을 하나 이상 골라주세요");
  const keywords = extractKeywords(approved.map((o) => o.answer));
  d.planted_trees = d.planted_trees.filter((p) => p.tree_id !== tree.id);
  d.planted_trees.push({
    tree_id: tree.id,
    age_band: input.ageBand,
    region: input.region,
    seeking_gender: input.seeking,
    keywords,
    planted_at: nowIso(),
  });
  d.forest_ornaments = d.forest_ornaments.filter((f) => f.tree_id !== tree.id);
  picked.forEach((ornament_id) => d.forest_ornaments.push({ tree_id: tree.id, ornament_id }));
  tree.ever_planted = true;
  save();
}
