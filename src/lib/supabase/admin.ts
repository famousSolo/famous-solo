import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * 관리자 클라이언트. SUPABASE_SECRET_KEY 는 RLS 를 우회하므로 서버 전용 작업에만 쓴다
 * (글 검수 결과 저장, 본인인증 결과 저장). 클라이언트 코드에서 import 하지 말 것.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY 가 없어요 (npm run setup)");
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
