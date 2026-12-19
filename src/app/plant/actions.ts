"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * 본인인증 결과 저장 (임시: "만 19세 이상" 체크 + 성별 선택을 그대로 믿는다).
 * TODO: 출시 전에 실제 본인인증(PASS 등) 결과를 서버에서 확인해 저장하도록 바꿔야 한다.
 * user_verifications 는 클라이언트가 못 쓰는 테이블이라 관리자 키로 저장한다.
 */
export async function saveVerification(input: { adult: boolean; gender: string }) {
  if (input.adult !== true) throw new Error("만 19세 이상만 숲에 들어갈 수 있어요");
  if (input.gender !== "male" && input.gender !== "female") throw new Error("성별을 골라주세요");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || data.user.is_anonymous) throw new Error("로그인이 필요해요");

  const { error } = await createAdminClient()
    .from("user_verifications")
    .upsert({ user_id: data.user.id, is_adult: true, gender: input.gender });
  if (error) throw error;
}
