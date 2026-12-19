<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- 아래는 팀이 관리하는 규칙. 위의 nextjs 블록은 `next dev`가 자동으로 관리하므로 수정하지 않는다. -->

# 소문난 솔로 작업 규칙

친구들이 써준 롤링페이퍼로 만나는 크리스마스 한정 데이팅 모바일 웹. 기획 요약과 할 일은 `docs/roadmap.md`, 실행 방법은 `README.md`.

## Git

- `main`에 직접 커밋하지 않는다. 기능마다 브랜치를 만들고 PR로 합친다.
- 커밋 전에 `npm run typecheck && npm run lint`를 통과시킨다.
- `.env.local` 등 비밀값 파일은 커밋하지 않는다. 새 환경 변수를 추가하면 `.env.example`에도 키를 추가한다.

## Next.js 16

- `middleware.ts` 대신 `src/proxy.ts`를 쓴다.
- Cache Components가 켜져 있다. `new Date()`, `searchParams`, `cookies()` 같은 요청 시점 값은 `<Suspense>` 안에서 읽거나 `await io()`를 먼저 호출해야 빌드된다. 확인은 `npm run build`.

## Supabase / DB

- 권한과 봉인 규칙은 화면이 아니라 RLS로 강제한다. 새 테이블은 RLS를 켜고 정책을 만든다.
- RLS 헬퍼 함수는 API에 노출되지 않는 `private` 스키마에 둔다.
- 클라이언트가 바꾸면 안 되는 컬럼(예: `ornaments.moderation_status`)은 컬럼 단위 grant로 막는다.
- 서버 전용 작업(검수 결과 저장, 본인인증 등)만 `SUPABASE_SECRET_KEY`를 쓴다. 이 키는 RLS를 우회하므로 클라이언트 코드에서 절대 쓰지 않는다.
- `src/types/database.ts`는 생성 파일이다. 직접 고치지 않는다.

### 스키마 바꾸는 법

**지금(첫 클라우드 배포 전)**: `supabase/migrations/20261219000000_init.sql`을 직접 고친다.
**첫 배포 후**: 기존 마이그레이션은 절대 고치지 않고 `npx supabase migration new <이름>`으로 새 파일을 만든다.

어느 쪽이든 고친 뒤에는:

```bash
npm run db:reset   # 로컬 DB를 마이그레이션으로 다시 생성
npm run db:types   # 타입 재생성 (같이 커밋)
npm run db:test    # RLS 규칙 테스트
```

RLS 정책을 추가하거나 바꾸면 `supabase/tests/`에 테스트도 추가한다.

### 설정 바꾸는 법

- 로그인 제공자, 리다이렉트 URL 같은 설정은 `supabase/config.jsonc`에서 바꾼다. 비밀값은 직접 쓰지 말고 `env(...)`로 읽는다.
- 바꾼 뒤 `npm run db:stop && npm run db:start`로 재시작해야 적용된다.
- 이 파일은 로컬에만 적용된다. 클라우드는 `npx supabase config push`로 따로 반영한다.

## 도메인 규칙

- 일정 날짜는 `src/lib/schedule.ts`와 마이그레이션의 `event_*` 함수 두 곳에 있다. 바꿀 때는 둘 다 고친다.
- 숲에서는 오너먼트 개수와 받은 별 개수를 보여주지 않는다 (인기 경쟁 없는 트리).
- 친구가 쓴 글을 AI가 대신 쓰지 않는다. AI는 검수와 키워드 추출에만 쓴다.
- 사용자에게 보이는 문구는 한국어로 쓴다.
