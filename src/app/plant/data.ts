/**
 * /plant (트리 심기) 데이터 (Supabase, 브라우저 클라이언트).
 *
 *  - 본인인증:   user_verifications (본인만 읽기). 저장은 서버 전용 → actions.ts (지금은 체크박스 임시 처리)
 *  - 고를 글:    ornaments (RLS: 개봉 후 approved 만). 비밀 오너먼트는 숲에 걸 수 없다
 *  - 심기:       planted_trees insert/update (RLS: 숲 열린 동안, 성인, approved 3개 이상)
 *               성별(gender)은 DB 트리거가 본인인증 값으로 채운다
 *  - 걸 글:      forest_ornaments 를 지우고 다시 insert
 *  - keywords:   규칙 기반으로 계산해서 저장 (나중에 서버 AI 로 바꿀 자리)
 */
import { extractKeywords } from "@/lib/ai";
import { currentPhase } from "@/lib/my-state";
import { MIN_ORNAMENTS_TO_PLANT, QUESTIONS } from "@/lib/questions";
import { createClient } from "@/lib/supabase/client";
import type { AgeBand, Gender, SeekingGender } from "@/lib/types";
import { saveVerification } from "./actions";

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

const supabase = () => createClient();

async function myTree() {
  const db = supabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) throw new Error("로그인이 필요해요");
  const { data, error } = await db
    .from("trees")
    .select("id")
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (error) throw error;
  return { userId: auth.user.id, treeId: data?.id ?? null };
}

export async function getPlantData(): Promise<PlantData> {
  const db = supabase();
  const phase = currentPhase();
  const { userId, treeId } = await myTree();
  const [v, orn, p] = await Promise.all([
    db.from("user_verifications").select("is_adult, gender").eq("user_id", userId).maybeSingle(),
    treeId
      ? db
          .from("ornaments")
          .select("id, question_key, answer, is_secret")
          .eq("tree_id", treeId)
          .order("created_at")
      : Promise.resolve({ data: [], error: null }),
    treeId
      ? db
          .from("planted_trees")
          .select("age_band, region, seeking_gender, forest_ornaments(ornament_id)")
          .eq("tree_id", treeId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (orn.error) throw orn.error;
  if (p.error) throw p.error;
  return {
    phase,
    verified: v.data ? { isAdult: v.data.is_adult, gender: v.data.gender as Gender } : null,
    ornaments: (orn.data ?? []).map((o) => ({
      id: o.id,
      question: QUESTIONS.find((q) => q.key === o.question_key)?.text ?? "",
      answer: o.answer,
      isSecret: o.is_secret,
    })),
    current: p.data
      ? {
          ageBand: p.data.age_band as AgeBand,
          region: p.data.region,
          seeking: p.data.seeking_gender as SeekingGender,
          picked: p.data.forest_ornaments.map((f) => f.ornament_id),
        }
      : null,
  };
}

/** 본인인증 (임시: 만 19세 이상 체크 + 성별) */
export async function verify(gender: Gender) {
  await saveVerification({ adult: true, gender });
}

export async function plantTree(input: {
  ageBand: AgeBand;
  region: string;
  seeking: SeekingGender;
  picked: string[];
}) {
  const db = supabase();
  const { treeId } = await myTree();
  if (!treeId) throw new Error("트리가 없어요");
  const { data: approved, error } = await db
    .from("ornaments")
    .select("id, answer, is_secret")
    .eq("tree_id", treeId);
  if (error) throw error;
  if (approved.length < MIN_ORNAMENTS_TO_PLANT)
    throw new Error(`롤링페이퍼가 ${MIN_ORNAMENTS_TO_PLANT}개 이상 있어야 심을 수 있어요`);
  const picked = input.picked.filter((id) => approved.some((o) => o.id === id && !o.is_secret));
  if (!picked.length) throw new Error("숲에 걸 글을 하나 이상 골라주세요");

  const up = await db.from("planted_trees").upsert({
    tree_id: treeId,
    age_band: input.ageBand,
    region: input.region,
    seeking_gender: input.seeking,
    keywords: extractKeywords(approved.map((o) => o.answer)),
  });
  if (up.error) {
    if (up.error.message.includes("row-level security"))
      throw new Error("지금은 숲에 심을 수 없어요 (숲이 열린 동안, 본인인증 후 가능)");
    throw up.error;
  }
  const del = await db.from("forest_ornaments").delete().eq("tree_id", treeId);
  if (del.error) throw del.error;
  const ins = await db
    .from("forest_ornaments")
    .insert(picked.map((ornament_id) => ({ tree_id: treeId, ornament_id })));
  if (ins.error) throw ins.error;
}
