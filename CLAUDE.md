@AGENTS.md

# 프로젝트 메모

- 기획 요약과 할 일: `docs/roadmap.md`, 실행 방법: `README.md`
- Next.js 16: `middleware.ts` 대신 `src/proxy.ts`. Cache Components가 켜져 있어 `new Date()`, `searchParams`, `cookies()`는 `<Suspense>` 안에서 읽거나 `await io()`를 먼저 호출해야 빌드된다.
- 권한/봉인 규칙은 RLS로 강제한다. 새 테이블을 만들면 RLS를 켜고 `supabase/tests/`에 테스트를 추가한다. RLS 헬퍼는 API에 노출되지 않는 `private` 스키마에 둔다.
- 스키마를 바꾸면 `npm run db:reset && npm run db:types`.
- 일정 날짜는 `src/lib/schedule.ts`와 마이그레이션 `event_*` 함수 두 곳에 있다.
- 사용자에게 보이는 문구는 한국어.
