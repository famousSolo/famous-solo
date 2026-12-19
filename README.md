# 소문난 솔로

친구들이 써준 롤링페이퍼로 나를 소개하고, 크리스마스 이브 자정에 열리는 숲에서 마음 맞는 사람을 만나는 모바일 웹.

## 기술 스택

| 영역       | 선택                                                    |
| ---------- | ------------------------------------------------------- |
| 프레임워크 | Next.js 16 (App Router, Cache Components) + TypeScript  |
| 스타일     | Tailwind CSS 4                                          |
| 백엔드     | Supabase (Postgres + RLS, Auth, Realtime, Storage)      |
| 로그인     | 카카오 (트리 주인) / 익명 로그인 (롤링페이퍼 작성 친구) |
| 배포       | Vercel + Supabase Cloud (예정)                          |

## 시작하기

필요한 것: Node 20+, Docker Desktop (로컬 Supabase용)

```bash
npm install
cp .env.example .env.local   # 값 채우기 (아래 참고)
npm run db:start             # 로컬 Supabase 시작 + 마이그레이션 적용
npm run dev                  # http://localhost:3000
```

`npm run db:start`가 끝나면 `npx supabase status`로 URL과 키를 확인해 `.env.local`에 넣는다.

### 카카오 로그인 설정

카카오 로그인은 앱이 직접 처리하고(OIDC, 닉네임만 요청) 받은 ID 토큰으로 Supabase 세션을 만든다. Supabase 기본 카카오 연동은 이메일·프로필 사진 동의를 강제해서 쓰지 않는다.

키는 팀 내부에서 공유받아 `.env.local`의 `SUPABASE_AUTH_EXTERNAL_KAKAO_*`에 넣고 `npm run db:stop && npm run db:start`. 카카오 앱을 새로 만든다면:

1. [Kakao Developers](https://developers.kakao.com)에서 앱 생성 → 카카오 로그인 ON, **OpenID Connect ON**
2. 동의항목: 닉네임만 설정
3. 리다이렉트 URI 등록 (앞뒤 공백 없이): `http://localhost:3000/auth/kakao/callback` (로컬), `https://<배포도메인>/auth/kakao/callback` (운영)
4. 클라이언트 시크릿 활성화

### 다른 사람이 DB를 바꾼 걸 받았을 때

`git pull` 후 `npm run db:reset`. (`db:start`만 하면 기존 DB가 그대로 남아 변경이 반영되지 않는다.)

### AI 코딩 도구를 쓸 때

작업 규칙은 `AGENTS.md`에 있다. Claude Code는 `CLAUDE.md`를 통해, Cursor·Codex 등은 `AGENTS.md`를 직접 자동으로 읽는다. 규칙을 바꿀 때는 `AGENTS.md`만 고친다.

## 스크립트

| 명령                                    | 설명                                     |
| --------------------------------------- | ---------------------------------------- |
| `npm run dev` / `build` / `start`       | Next.js                                  |
| `npm run lint` / `typecheck` / `format` | 정적 검사                                |
| `npm run db:start` / `db:stop`          | 로컬 Supabase                            |
| `npm run db:reset`                      | DB 초기화 후 마이그레이션 재적용         |
| `npm run db:types`                      | DB 스키마로 `src/types/database.ts` 생성 |
| `npm run db:test`                       | RLS 봉인 규칙 스모크 테스트              |

## 구조

```
src/
  app/                 라우트 (/, /login, /auth/kakao)
  lib/
    schedule.ts        일정과 단계(writing → waiting → forest → closed)
    questions.ts       질문형 롤링페이퍼 문항
    validation.ts      입력 검증 (zod)
    auth/kakao.ts      카카오 OIDC 로그인
    supabase/          브라우저·서버·proxy용 Supabase 클라이언트
  proxy.ts             세션 갱신 (Next 16에서 middleware가 proxy로 바뀜)
  types/database.ts    생성된 DB 타입 (직접 수정 금지)
supabase/
  migrations/          스키마 + RLS
  tests/               RLS 테스트
docs/roadmap.md        MVP 범위와 할 일
```

## 핵심 규칙은 DB가 지킨다

봉인, 수정 기한, 별 비공개 같은 규칙은 UI가 아니라 Supabase RLS로 강제한다. 자세한 내용은 `supabase/migrations/20261219000000_init.sql` 상단 주석 참고.

일정 날짜는 두 곳에 있다: `src/lib/schedule.ts`와 마이그레이션의 `event_*` 함수. 바꿀 때는 둘 다 고친다. 화면 테스트용으로 `NEXT_PUBLIC_FAKE_NOW`를 설정하면 앱의 현재 시각을 바꿀 수 있다 (DB는 실제 시각을 쓴다).
