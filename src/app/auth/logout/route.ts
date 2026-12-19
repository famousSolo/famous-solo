import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 로그아웃: <form action="/auth/logout" method="post"> 로 호출한다. */
export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
