# 소문난 솔로

친구들이 써준 롤링페이퍼로 나를 소개하고, 크리스마스 이브 자정에 열리는 숲에서 마음 맞는 사람을 만나는 모바일 웹.

## 처음 시작하기

### 1. 설치할 것 (한 번만)

| 프로그램                                                         | 버전                | 확인 방법       |
| ---------------------------------------------------------------- | ------------------- | --------------- |
| [Git](https://git-scm.com)                                       | 아무거나            | `git --version` |
| [Node.js](https://nodejs.org)                                    | 20.9 이상 (22 권장) | `node -v`       |
| [Docker Desktop](https://www.docker.com/products/docker-desktop) | 최신                | `docker info`   |

- 설치 후에는 **터미널(VS Code 포함)을 완전히 껐다 켜야** 새 프로그램을 인식한다.
- Windows는 Docker Desktop 설치 중 WSL2 설치를 안내하면 따른다.
- Supabase CLI는 따로 설치하지 않는다 (`npm install`에 포함).

### 2. 팀장에게 받을 것

카카오 키 두 개뿐이다. 받으면 프로젝트 폴더의 `.env.local` 파일 맨 위 두 줄에 넣는다.

```
SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID=받은값
SUPABASE_AUTH_EXTERNAL_KAKAO_SECRET=받은값
```

키가 없어도 로그인 말고는 다 개발할 수 있다. `.env.local`은 git에 올라가지 않는다. 절대 커밋하지 않는다.

### 3. 실행

Docker Desktop을 켜고 프로젝트 폴더에서:

```bash
git clone https://github.com/famousSolo/famous-solo.git
cd famous-solo
npm install
npm run setup     # .env.local 생성, 로컬 DB 시작, 값 자동 입력 (처음엔 몇 분)
                  # → 만들어진 .env.local 에 카카오 키를 넣고 npm run setup 한 번 더
npm run dev       # http://localhost:3000
```

| 주소                   | 내용                           |
| ---------------------- | ------------------------------ |
| http://localhost:3000  | 앱                             |
| http://localhost:54323 | DB 관리 화면 (Supabase Studio) |

## 매일 할 일

| 상황                             | 명령                                                                                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 컴퓨터를 켠 뒤                   | Docker Desktop 켜기 → `npm run db:start` → `npm run dev`                                                                                                                                                                  |
| `git pull`로 남의 작업을 받은 뒤 | `npm install` → `npm run db:reset`                                                                                                                                                                                        |
| 작업 시작                        | `git switch -c feat/작업이름` (main에 직접 커밋 금지)                                                                                                                                                                     |
| PR 올리기 전                     | 최신 main 반영(`git fetch origin && git rebase origin/main`) → `npm run db:reset` → `npm run typecheck && npm run lint` → push → PR. 자세한 순서와 충돌 해결은 `AGENTS.md` (AI에게 "PR 올려줘"라고 하면 이 순서대로 한다) |

`npm run db:reset`은 로컬 DB를 지우고 최신 구조로 다시 만든다 (로컬 테스트 데이터는 사라진다).

DB 구조(테이블, 컬럼)를 바꿀 때는 Studio에서 직접 바꾸지 말고 마이그레이션 파일로 바꾼다. 다른 사람이 쓰는 테이블이면 팀 채팅에 미리 알린다.

## AI 코딩 도구 (바이브 코딩)

Claude Code, Cursor, Codex 등은 `AGENTS.md`의 프로젝트 규칙을 자동으로 읽는다 (Claude Code는 `CLAUDE.md` → `AGENTS.md`). 그래서 "트리 만들기 화면 만들어줘"처럼 요청하면 된다. 규칙을 바꿀 때는 `AGENTS.md`만 고친다.

## 문제 해결

| 증상                                         | 해결                                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm: command not found`                     | Node 설치 후 터미널(또는 VS Code)을 완전히 껐다 켠다                                              |
| `Docker 가 실행 중이 아니에요` / docker 에러 | Docker Desktop을 켜고 고래 아이콘이 멈출 때까지 기다린 뒤 다시 실행                               |
| 포트 54321/54322 사용 중                     | `npx supabase stop --all` 후 `npm run setup`                                                      |
| 로그인 후 `/login?error=auth`                | `npm run dev` 터미널의 `[kakao login] ...` 줄 확인. 키 오타면 `.env.local` 고치고 `npm run setup` |
| 화면에 DB 관련 에러, 테이블/컬럼 없음        | `npm run db:reset`                                                                                |
| 타입 에러 (`Database` 타입이 안 맞음)        | `npm run db:types`                                                                                |

## 스크립트

| 명령                                    | 설명                                             |
| --------------------------------------- | ------------------------------------------------ |
| `npm run setup`                         | 로컬 환경 세팅 (DB 재시작 + `.env.local` 채우기) |
| `npm run dev` / `build` / `start`       | Next.js                                          |
| `npm run lint` / `typecheck` / `format` | 정적 검사, 포맷                                  |
| `npm run db:start` / `db:stop`          | 로컬 Supabase 켜기/끄기                          |
| `npm run db:reset`                      | DB 초기화 후 마이그레이션 재적용                 |
| `npm run db:types`                      | DB 스키마로 `src/types/database.ts` 생성         |
| `npm run db:test`                       | RLS 규칙 테스트                                  |

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres + RLS, Auth, Realtime) · 카카오 로그인(OIDC) · 배포 예정: Vercel + Supabase Cloud

구조, 규칙, 로그인 동작 방식은 `AGENTS.md`, 할 일은 `docs/roadmap.md`.

## 관리자 메모 (팀장만)

- 카카오 앱 설정 ([Kakao Developers](https://developers.kakao.com)): 카카오 로그인 ON, OpenID Connect ON, 동의항목은 닉네임만, 클라이언트 시크릿 ON, 리다이렉트 URI는 로컬 `http://localhost:3000/auth/kakao/callback`과 운영 `https://<배포도메인>/auth/kakao/callback` (앞뒤 공백 없이). 플랫폼 → Web에 배포 도메인 등록.
- 운영 Supabase: 프로젝트 `xldwppztvlkigunrxtnc` (서울). Auth 설정은 `supabase/config.jsonc`의 `remotes.production`에 운영 전용 값(Site URL 등)을 두고 `npx supabase config diff --remote`로 확인한 뒤 `npx supabase config push --remote`로 반영한다. diff에 의도하지 않은 항목이 있으면 push하지 말고 `remotes.production`에 운영값을 고정한다.
- 마이그레이션 배포: PR이 main에 합쳐진 뒤 `npx supabase link --project-ref xldwppztvlkigunrxtnc` (최초 1회) → `npx supabase db push --remote`. 앱 코드는 Vercel이 main push 때 자동 배포한다. 새 컬럼을 쓰는 코드가 먼저 배포되면 에러가 나므로 **DB push를 먼저** 한다.
- Vercel: 서버 지역은 `vercel.json`에서 서울(icn1)로 고정. 환경 변수는 Vercel 대시보드 → Settings → Environment Variables에 한 번 넣으면 이후 배포에 계속 쓰인다.
