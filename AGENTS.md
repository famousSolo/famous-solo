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

친구들이 써준 롤링페이퍼로 만나는 크리스마스 한정 데이팅 모바일 웹. 할 일과 MVP 범위는 `docs/roadmap.md`, 사람용 안내는 `README.md`.

팀원은 개발 경험이 적을 수 있다. 명령을 안내할 때는 그대로 복사해 실행할 수 있게 쓰고, 이 문서와 README에 있는 절차를 따른다.

## 로컬 환경

- 필요한 것: Git, Node 20.9+, Docker Desktop(실행 중이어야 함). Supabase CLI는 devDependency라 `npx supabase`로 쓴다.
- 처음 세팅과 환경 변수 문제는 모두 `npm run setup`으로 해결한다. 이 스크립트가 `.env.local`을 만들고, 로컬 Supabase를 재시작하고, URL/키를 채운다. 사람이 직접 넣는 값은 카카오 키 두 개(`SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_KAKAO_SECRET`)뿐이다.
- 카카오 키가 없으면 로그인만 안 되고 나머지 개발은 가능하다. 키 값을 추측하거나 만들어내지 말고 팀장에게 받으라고 안내한다.
- `git pull` 후에는 `npm install && npm run db:reset`.
- 문제 해결 표는 README의 "문제 해결" 참고.

## Git

- `main`에 직접 커밋하지 않는다. `feat/<작업이름>` 브랜치를 만들고 PR로 합친다.
- 커밋 전에 `npm run typecheck && npm run lint`를 통과시킨다. 라우트나 데이터 읽는 방식을 바꿨으면 `npm run build`도.
- `.env.local` 등 비밀값 파일은 절대 커밋하지 않는다. 새 환경 변수를 추가하면 `.env.example`에도 키(값 없이)를 추가한다.
- 강제 push는 자기 브랜치에만, 항상 `git push --force-with-lease`로 한다. `main`에는 절대 강제 push하지 않는다.

### PR 올리기 전 순서

다른 사람의 작업이 먼저 `main`에 합쳐졌을 수 있으므로, 최신 `main`을 반영하고 내 컴퓨터에서 확인한 뒤 올린다.

```bash
git fetch origin
git rebase origin/main            # 충돌 나면 아래 "충돌 해결"
npm install
npm run db:reset                  # 남이 추가한 마이그레이션까지 적용 (SQL 에러가 나면 같은 걸 바꾼 것)
npm run db:types                  # 타입이 바뀌면 같이 커밋
npm run db:test
npm run typecheck && npm run lint
git push --force-with-lease       # 처음 push면 git push -u origin <브랜치>
```

### 충돌 해결

1. `git status`로 충돌 파일을 확인한다.
2. 파일별로 해결한다:

| 충돌 파일               | 해결                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/types/database.ts` | 손으로 합치지 않는다. 아무 쪽이나 고른 뒤 `npm run db:reset && npm run db:types`로 다시 만든다                |
| `package-lock.json`     | `main` 쪽을 고른 뒤 `npm install`로 다시 만든다                                                               |
| `supabase/migrations/*` | 서로 다른 파일이면 충돌이 나지 않는다. 같은 파일이면 양쪽 변경을 모두 남기고 `db:reset`, `db:test`로 확인한다 |
| 그 외 코드              | `<<<<<<<` ~ `>>>>>>>` 구간을 읽고 양쪽 의도를 모두 살려 합친다. 한쪽을 통째로 버리지 않는다                   |

3. `git add <파일>` → `git rebase --continue`. 다 끝나면 위 "PR 올리기 전 순서"의 확인 명령을 다시 돌린다.

- rebase 중에는 `--ours` = `main` 쪽, `--theirs` = 내 커밋 쪽이다 (merge와 반대).
- 무엇을 했는지 모를 만큼 엉켰을 때만 `git rebase --abort`로 rebase 직전 상태로 돌아가 다시 시도한다. 작업 내용은 사라지지 않는다.
- rebase가 부담스러우면 `git merge origin/main`으로 대신해도 된다 (강제 push 불필요).

## 구조

```
src/
  app/                       라우트
    page.tsx                 랜딩
    login/page.tsx           로그인 화면 (디자인 자유롭게 변경 가능)
    auth/kakao/              카카오 로그인 시작 · 콜백 (로직, 건드리지 않기)
    auth/logout/route.ts     로그아웃 (POST)
  lib/
    auth/kakao.ts            카카오 OIDC 로그인 로직
    auth/user.ts             getCurrentUser(), requireKakaoUser()
    supabase/client.ts       브라우저용 Supabase 클라이언트 ("use client" 컴포넌트)
    supabase/server.ts       서버용 Supabase 클라이언트 (서버 컴포넌트, 서버 액션, 라우트 핸들러)
    supabase/proxy.ts        세션 갱신 (src/proxy.ts 에서 사용)
    schedule.ts              일정과 단계 (writing → waiting → forest → closed)
    questions.ts             롤링페이퍼 질문 문항
    validation.ts            입력 검증 (zod)
  proxy.ts                   Next 16의 middleware
  types/database.ts          생성된 DB 타입 (직접 수정 금지, npm run db:types)
supabase/
  config.jsonc               로컬 Supabase 설정
  migrations/                DB 스키마 + RLS
  tests/                     RLS 테스트 (npm run db:test)
scripts/setup.mjs            로컬 환경 세팅
```

## 로그인 (카카오)

- 동작: `/auth/kakao` → 카카오(닉네임만 요청, OIDC) → `/auth/kakao/callback`이 ID 토큰으로 `supabase.auth.signInWithIdToken` → 세션 쿠키. Supabase 기본 카카오 OAuth(`signInWithOAuth`)는 이메일·프로필 사진 동의를 강제하므로 **쓰지 않는다**.
- 로그인 버튼/링크는 `<a href="/auth/kakao?next=/돌아올경로">`로 만든다 (경로는 `encodeURIComponent`). 라우트 핸들러로 가야 하므로 `<Link>`가 아니라 `<a>`. 로그인 화면 디자인은 자유롭게 바꿔도 되고 이 링크만 유지하면 된다.
- 현재 사용자: 서버에서 `getCurrentUser()` (없으면 null). 카카오 로그인이 필요한 페이지는 `await requireKakaoUser("/현재경로")`.
- 로그아웃: `<form action="/auth/logout" method="post"><button>로그아웃</button></form>`.
- 트리 주인은 카카오 로그인, 롤링페이퍼를 쓰는 친구는 가입 없이 익명 로그인(`supabase.auth.signInAnonymously()`)을 쓴다. 익명 사용자는 `user.is_anonymous === true`이고 트리를 만들 수 없다(RLS).
- 프로필(`profiles`)은 가입 시 트리거가 자동으로 만든다 (닉네임 = 카카오 닉네임).
- 카카오 콘솔 설정(리다이렉트 URI, 동의항목 등)은 팀장만 바꾼다. 팀원에게 콘솔 변경을 안내하지 않는다.

## Next.js 16

- 이 버전은 학습 데이터와 다를 수 있다. 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 문서를 확인한다.
- `middleware.ts` 대신 `src/proxy.ts`.
- Cache Components가 켜져 있다. `new Date()`, `searchParams`, `cookies()`, DB 조회 같은 요청 시점 값은 `<Suspense>` 안의 컴포넌트에서 읽거나 `await io()`(`next/cache`)를 먼저 호출해야 빌드된다. `src/app/page.tsx`, `src/app/login/page.tsx`가 예시. 확인은 `npm run build`.
- 페이지 props 타입은 전역 `PageProps<"/경로">`, `LayoutProps<"/경로">`를 쓴다.

## 화면

- 모바일 웹 우선. 루트 레이아웃이 `max-w-md` 가운데 정렬을 해 둔다.
- 색은 `globals.css`의 토큰(`bg-forest`, `text-snow`, `bg-gold`, `text-berry`)을 쓴다.
- 사용자에게 보이는 문구는 한국어.

## Supabase / DB

- 권한과 봉인 규칙은 화면이 아니라 RLS로 강제한다 (스키마 상단 주석에 규칙 목록). 새 테이블은 RLS를 켜고 정책을 만든다.
- 화면에서 데이터를 읽고 쓸 때는 일반 Supabase 클라이언트(`lib/supabase/server.ts` 또는 `client.ts`)를 쓰고 RLS가 막게 둔다.
- RLS 헬퍼 함수는 API에 노출되지 않는 `private` 스키마에 둔다.
- 클라이언트가 바꾸면 안 되는 컬럼(예: `ornaments.moderation_status`)은 컬럼 단위 grant로 막는다.
- `SUPABASE_SECRET_KEY`는 RLS를 우회한다. 서버 전용 작업(검수 결과 저장, 본인인증 등)에만 쓰고 클라이언트 코드나 `NEXT_PUBLIC_` 변수에는 절대 쓰지 않는다.
- 일정 관련 DB 규칙은 실제 시각(`now()`)을 쓴다. 지금(12월 1~23일)은 작성 기간이라 개봉 후 화면은 `NEXT_PUBLIC_FAKE_NOW`로 앱 쪽만 확인할 수 있다.

### 테스트 데이터

- 테스트 데이터는 각자 로컬 DB에만 있으면 된다. 공유하지 않는다.
- `db:reset`을 하면 로컬 데이터는 모두 지워진다 (구조만 다시 만들어진다).
- 날짜 규칙 때문에 지금은 화면에서 만들 수 없는 데이터(개봉된 글, 숲에 심은 나무, 별, 매칭)는 Studio의 Table Editor나 SQL Editor로 넣는다. Studio는 관리자 권한이라 RLS가 적용되지 않는다. 승인된 글로 보이려면 `ornaments.moderation_status = 'approved'`.

### 스키마 바꾸는 법

DB에는 **구조**(테이블, 컬럼, 함수, RLS 정책)와 **데이터**가 있다. 둘을 다르게 다룬다.

- **구조는 반드시 마이그레이션 파일로** 바꾼다. 코드가 구조에 의존하므로, 파일로 남지 않은 구조 변경은 다른 팀원과 배포 서버에서 에러가 난다.
- **기존 마이그레이션 파일은 고치지 않는다** (`20261219000000_init.sql` 포함). 이미 다른 사람 DB에 적용됐기 때문이다. 바꿀 게 있으면 새 파일을 만든다:
  ```bash
  npx supabase migration new <변경_이름>   # 예: add_ornament_color
  ```
  파일 이름에 시각이 붙으므로 여러 명이 동시에 만들어도 git 충돌이 나지 않고, `db:reset` 때 시각 순서대로 모두 적용된다.
- **Studio(http://localhost:54323)에서 구조를 바꾸지 않는다.** 내 DB에만 적용되고 다음 `db:reset` 때 사라진다. 데이터를 넣고 보는 용도로는 써도 된다.
- 여러 사람이 쓰는 테이블(`trees`, `ornaments` 등)을 바꿀 때는 팀 채팅에 미리 알리라고 사용자에게 안내한다. 두 사람이 같은 컬럼을 바꾸면 git 충돌 없이 `db:reset`에서 SQL 에러로 드러난다.
- 클라우드 배포 이후, rebase했더니 내 마이그레이션 시각이 `main`의 최신 마이그레이션보다 앞서면 `migration new`로 새 파일을 만들어 내용을 옮긴다 (클라우드는 순서가 앞선 파일을 거부한다).

마이그레이션을 추가한 뒤에는 항상:

```bash
npm run db:reset   # 로컬 DB를 마이그레이션으로 다시 생성
npm run db:types   # 타입 재생성 (같이 커밋)
npm run db:test    # RLS 규칙 테스트
```

RLS 정책을 추가하거나 바꾸면 `supabase/tests/`에 테스트도 추가한다.

### 설정 바꾸는 법

- `supabase/config.jsonc`를 고친다. 비밀값은 직접 쓰지 말고 `env(...)`로 `.env.local`에서 읽는다.
- 바꾼 뒤 `npm run setup`(또는 `npx supabase stop && npx supabase start`)으로 재시작해야 적용된다.
- 이 파일은 로컬에만 적용된다. 클라우드는 `npx supabase config push`로 따로 반영한다.

## 도메인 규칙

- 일정 날짜는 `src/lib/schedule.ts`와 마이그레이션의 `event_*` 함수 두 곳에 있다. 바꿀 때는 둘 다 고친다.
- 개봉 전(12/24 0시 KST 전)에는 트리 주인에게 글 내용을 절대 보여주지 않는다. 개수만(`my_ornament_count()` RPC).
- 숲에서는 오너먼트 개수와 받은 별 개수를 보여주지 않는다 (인기 경쟁 없는 트리).
- 숲에서는 사진을 보여주지 않는다. 사진은 대화 후 서로 동의할 때만.
- 친구가 쓴 글을 AI가 대신 쓰지 않는다. AI는 검수와 키워드 추출에만 쓴다.
- 카카오에서 닉네임 외의 정보를 요청하지 않는다.
