"use server";

import { isAbusive } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * 방금 쓰거나 고친 글을 검수한다 (규칙 기반 욕설 검사). 나중에 AI 검수로 바꿀 자리.
 * 작성자 본인만 부를 수 있다. 검수 상태는 클라이언트가 못 바꾸므로 관리자 키로 저장한다.
 */
export async function moderateOrnament(id: string): Promise<"approved" | "rejected"> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("로그인이 필요해요");

  // RLS: 작성자는 자기 글만 읽을 수 있다 → 남의 글 id 를 보내면 찾지 못한다
  const { data: o, error } = await supabase
    .from("ornaments")
    .select("id, answer, author_nickname")
    .eq("id", id)
    .eq("author_id", data.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!o) throw new Error("글을 찾을 수 없어요");

  const status = isAbusive(o.answer) || isAbusive(o.author_nickname) ? "rejected" : "approved";
  const res = await createAdminClient()
    .from("ornaments")
    .update({ moderation_status: status })
    .eq("id", o.id);
  if (res.error) throw res.error;
  return status;
}
