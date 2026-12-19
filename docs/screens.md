# 화면 구성

모든 화면이 Supabase(실제 DB)로 동작한다. 페이지마다 데이터 읽기·쓰기는 그 폴더의 `data.ts`에 모여 있고, 관리자 키가 필요한 서버 작업은 `actions.ts`에 있다.

## 원칙: 페이지 하나 = 폴더 하나

프론트·백 역할을 나누지 않고 **페이지 단위로 맡는다.** 한 페이지에 필요한 건 그 폴더 안에 다 있다.

```
src/app/<페이지>/
  page.tsx          라우트 (얇게: Suspense + 화면 컴포넌트)
  _components/      이 페이지에서만 쓰는 화면 조각 ("use client")
  data.ts           이 페이지의 데이터 읽기·쓰기 (브라우저 Supabase 클라이언트, RLS 가 막는다)
  actions.ts        서버 함수 ("use server"). 관리자 키가 필요한 작업만 (검수 결과·본인인증 저장)
```

`_` 로 시작하는 폴더는 Next.js 라우트가 되지 않는다(private folder).

## 전체 구조

```
src/
  app/
    page.tsx + _landing/        S-01 랜딩 (스노우볼)
    login/                      S-02 로그인 (+ 체험 계정 버튼, actions.ts)
    t/[slug]/                   W-01·W-02 친구가 쓰는 롤링페이퍼 (익명 로그인 + 닉네임)
      actions.ts                저장 후 규칙 기반 검수 (moderation_status 저장)
    tree/                       내 트리: 상태에 따라 화면이 바뀜
      _components/
        SealedView.tsx          T-01 봉인 (선물 상자 스노우볼 + 도착 개수)
        Reader.tsx              T-02 한 장씩 넘겨 읽기
        ChoiceView.tsx          T-03 간직할까, 심을까?
        KeepView.tsx            K-01 소장 홈 (숲에 공개 스위치)
        PublicView.tsx          G-01 공개 홈 (숲에 공개 스위치)
        MemoryView.tsx          M-01 추억 모드 + 숲 리포트
        TreeScreen.tsx          위 화면들을 상태별로 전환
    waiting/                    U-01 자정 대기실 (Realtime Presence 접속자 수)
    plant/                      P-01 숲에 트리 심기
      actions.ts                본인인증 저장 (지금은 체크박스 임시 처리)
    forest/                     F-01~F-04 숲 + AI 루돌프 + K-02 숲 입구
      _components/
        forest-engine.ts        Phaser 게임 (맵·캐릭터·루돌프 이동·조이스틱)
        textures.ts             코드로 그린 픽셀 그림
        ForestScreen.tsx        화면 (상단 버튼·필터·카드·목록) ↔ 엔진은 콜백으로만 연결
        RudolfSheet.tsx, TreeCard.tsx, TreeList.tsx, Filter.tsx, ForestEntrance.tsx
      guide.ts                  루돌프 추천 규칙 (나중에 LLM 으로 바꿀 자리)
    chat/                       C-01 대화 목록
      [matchId]/                대화방 (첫 마디 추천, 비밀 오너먼트, 스캠 경고, 신고·차단)
  components/sosol/             여러 페이지가 같이 쓰는 것
    AppBar, TabBar(+첫 방문 탭 안내), BottomCTA(버튼 스타일), MenuList, Toast, SnowGlobe, DevPhase, icons
  lib/
    my-state.ts                 날짜 단계 + 내 트리 상태 (봉인/간직/공개/추억), 탭바·내 트리·숲이 같이 씀
    ai.ts                       규칙 기반 검수·키워드 추출·첫 마디 추천 (나중에 서버 LLM 으로 바꿀 자리)
    types.ts                    나이대·성별 타입 (DB check 제약과 같은 값)
    supabase/admin.ts           관리자 클라이언트 (서버 전용, RLS 우회)
```

화면 ID(S-01, T-01 …)는 화면설계도와 같다.

## 화면 확인하기 (카카오 키 없이)

로컬 Supabase가 떠 있어야 한다 (`npm run setup`).

```bash
npm install
npm run db:reset
npm run dev
```

1. http://localhost:3000/login → **"체험 계정으로 둘러보기"**. 누를 때마다 새 체험 계정이 만들어진다.
   - 체험 계정은 DB 에서도 항상 **이브 자정 이후**다. 친구 글 4개가 도착한 트리로 읽기 → 간직/심기 → 숲 → 별 → 매칭까지 바로 체험할 수 있다.
   - 숲에는 체험 봇 8명의 나무가 있고, 심으면 그중 3명이 먼저 별을 달아 둔다.
   - 실제 사용자와 분리된다 (체험 계정은 체험 나무만 보고, 실제 사용자는 체험 나무를 못 본다).
   - **배포 사이트**에서는 `/login?demo=1` 로 들어왔을 때만 버튼이 보인다.
2. 친구 글쓰기는 내 트리 링크(`/t/...`)를 **다른 브라우저(시크릿 창)** 에서 연다. 같은 브라우저에서는 "개발용: 친구 입장으로 써보기".

숲의 가짜 산책자 3명은 `npm run dev`에서만 보인다. 규칙은 `supabase/migrations/*_demo_mode.sql` 상단 주석.

## 페이지별 데이터

| 페이지    | 폴더       | data.ts 주요 함수                                                      | 쓰는 것                                                                               |
| --------- | ---------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 친구 작성 | `t/[slug]` | `getTree`, `ensureAnonUser`, `saveOrnament`, `deleteOrnament`          | `signInAnonymously()`, `ornaments`, 저장 후 `actions.ts`의 검수                       |
| 내 트리   | `tree`     | `getMyTree`, `chooseKeep`, `sendThanks`, `withdrawTree`, `replantTree` | 처음 들어오면 `trees` 생성. 봉인 중엔 `my_ornament_count()`만, 개봉 후 `ornaments`    |
| 대기실    | `waiting`  | (화면 안)                                                              | Realtime Presence 채널 `waiting-room`                                                 |
| 트리 심기 | `plant`    | `getPlantData`, `verify`, `plantTree`                                  | `user_verifications`(읽기), `planted_trees`, `forest_ornaments`. 본인인증 저장은 서버 |
| 숲        | `forest`   | `getForest`, `giveStar`, `getForestCount`                              | `planted_trees` + `forest_ornaments`, `stars` insert (매칭은 트리거)                  |
| 대화      | `chat`     | `getRooms`, `getRoom`, `sendMessage`, `onMessage`                      | `my_rooms()`, `get_match_room()`, `messages`, Realtime                                |

로그인 확인은 `useCurrentUser()`(`src/lib/auth/useCurrentUser.ts`). 카카오(또는 개발용) 로그인 세션만 인정하고, 없거나 익명이면 `/login`으로 보낸다.

## 아직 남은 것

| 기능                | 지금                                                 | 해야 할 것                                                 |
| ------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| 본인인증            | "만 19세 이상" 체크 + 성별 선택을 서버가 그대로 저장 | 출시 전 실제 본인인증(PASS 등) 결과를 서버에서 확인해 저장 |
| 글 검수             | 규칙 기반 욕설 검사 (`lib/ai.ts` `isAbusive`)        | 필요하면 AI 검수로 교체 (`t/[slug]/actions.ts`)            |
| 고마워요 보내기     | `trees.thanks_message`에 저장만                      | 글 쓴 친구에게 알리는 방법                                 |
| 숲에 공개 다시 켜기 | 마지막 심기 설정을 그 기기에 저장                    | 다른 기기에서도 되게 하려면 `planted_trees`에 숨김 컬럼    |
| 숲의 다른 사람 위치 | 개발 중에만 가짜 산책자                              | Realtime Presence / Broadcast                              |

나무 위치·모양은 DB에 저장하지 않고 `tree_id`와 키워드로 계산한다(`forest/data.ts` `treePosition`).

## 도메인 규칙을 지킨 부분

- 질문은 `lib/questions.ts`의 4개(`question_key`), 나이대는 `age_band`(`'25-29'`), 찾는 상대는 `seeking_gender`(`male`/`female`/`any`)
- 일정은 `lib/schedule.ts`의 `getPhase()` (DEV 버튼은 화면 쪽만 바꾸는 개발용 덮어쓰기)
- 개봉 전에는 글 내용을 읽지 않고 개수만 쓴다(`my_ornament_count`). 친구에게는 개수도 보여주지 않는다
- 숲에서는 오너먼트 개수·받은 별 개수·사진을 보여주지 않는다
- AI는 친구 글을 새로 쓰지 않는다. 검수·키워드·루돌프 추천·첫 마디 도우미는 있는 글을 인용만 한다
- 색은 `globals.css` 토큰(`bg-forest`, `text-snow`, `bg-gold`, `text-berry`, `text-ink` 등) + Tailwind

## 주의

- main에 합치면 Vercel이 자동 배포한다. 새 마이그레이션은 클라우드 DB에도 따로 반영해야 한다 (팀장).
- 숲 화면은 `phaser`가 필요하다. `npm install`이면 같이 설치된다.
