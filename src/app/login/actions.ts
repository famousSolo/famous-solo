"use server";

import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const NICKNAMES = ["산타지망생", "캐롤중독", "눈오리", "트리장인", "핫초코", "양말요정"];

/**
 * 체험 계정으로 시작한다 (배포 사이트에서도 동작).
 * 누를 때마다 새 체험 계정을 만들고 로그인 쿠키를 심는다. 체험 계정은 DB 에서 항상 "이브 자정 이후"이고,
 * 실제 사용자와 분리된 체험 숲(봇 8명)만 본다 (supabase/migrations/*_demo_mode.sql).
 */
export async function startDemo(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const admin = createAdminClient();
    const email = `demo-${randomBytes(6).toString("hex")}@demo.sosol`;
    const password = randomBytes(18).toString("base64url");
    const nickname = NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)];

    // app_metadata 는 사용자가 못 바꾸는 값이라 체험 표시로 쓴다
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { demo: true },
      user_metadata: { nickname },
    });
    if (created.error || !created.data.user)
      throw created.error ?? new Error("체험 계정 생성 실패");

    const prep = await admin.rpc("demo_prepare", { p_user: created.data.user.id });
    if (prep.error) throw prep.error;

    // 이 요청의 쿠키에 로그인 세션을 심는다
    const supabase = await createClient();
    const signIn = await supabase.auth.signInWithPassword({ email, password });
    if (signIn.error) throw signIn.error;
    return { ok: true };
  } catch (e) {
    console.error("startDemo", e);
    return { ok: false, message: "체험 계정을 만들지 못했어요. 잠시 후 다시 시도해 주세요" };
  }
}
