# 화면 구성 (프로토타입 화면 이식)

프로토타입에서 만든 화면을 이 저장소 구조로 옮겼다. **DB 연동 전이라 데이터는 가짜(브라우저 저장소)** 로 돌아가고, 페이지마다 `data.ts` 한 파일만 Supabase 쿼리로 바꾸면 실제 데이터로 바뀐다.

- 브랜치: `feat/prototype-screens`
- 건드리지 않은 것: 로그인 로직(`auth/kakao`), `lib/supabase`, 마이그레이션, `types/database.ts`, `globals.css`
- 바꾼 기존 파일: `src/app/page.tsx`(랜딩), `src/app/login/page.tsx`(로그인 디자인, 카카오 링크는 그대로), `package.json`(`phaser` 추가, 숲 화면용)

## 원칙: 페이지 하나 = 폴더 하나

프론트·백 역할을 나누지 않고 **페이지 단위로 맡는다.** 한 페이지에 필요한 건 그 폴더 안에 다 있다.

```
src/app/<페이지>/
  page.tsx          라우트 (얇게: Suspense + 화면 컴포넌트)
  _components/      이 페이지에서만 쓰는 화면 조각 ("use client")
  data.ts           이 페이지의 데이터 읽기·쓰기 전부 ← DB 연동은 여기만 바꾼다
```

`_` 로 시작하는 폴더는 Next.js 라우트가 되지 않는다(private folder).

## 전체 구조

```
src/
  app/
    page.tsx + _landing/        S-01 랜딩 (스노우볼)
    login/                      S-02 로그인 (+ 개발용 가짜 로그인 버튼)
    t/[slug]/                   W-01·W-02 친구가 쓰는 롤링페이퍼 (익명 로그인 + 닉네임)
    tree/                       내 트리: 상태에 따라 화면이 바뀜
      _components/
        SealedView.tsx          T-01 봉인 (선물 상자 스노우볼 + 도착 개수)
        Reader.tsx              T-02 한 장씩 넘겨 읽기
        ChoiceView.tsx          T-03 간직할까, 심을까?
        KeepView.tsx            K-01 소장 홈
        PublicView.tsx          G-01 공개 홈 (나무 거두기)
        MemoryView.tsx          M-01 추억 모드 + 숲 리포트
        TreeScreen.tsx          위 화면들을 상태별로 전환
    waiting/                    U-01 자정 대기실
    plant/                      P-01 숲에 트리 심기
    forest/                     F-01~F-04 숲 + AI 루돌프 + K-02 숲 입구
      _components/
        forest-engine.ts        Phaser 게임 (맵·캐릭터·루돌프 이동·조이스틱)
        textures.ts             코드로 그린 픽셀 그림
        ForestScreen.tsx        화면 (상단 버튼·필터·카드·목록) ↔ 엔진은 콜백으로만 연결
        RudolfSheet.tsx, TreeCard.tsx, TreeList.tsx, Filter.tsx, ForestEntrance.tsx
      guide.ts                  루돌프 추천 규칙 (나중에 LLM 으로 바꿀 자리)
    chat/                       C-01 대화 목록
      [matchId]/                대화방 (첫 마디 추천, 비밀 오너먼트, 스캠 경고)
  components/sosol/             여러 페이지가 같이 쓰는 것
    AppBar, TabBar, BottomCTA(버튼 스타일), MenuList, Toast, SnowGlobe, DevPhase, icons
  lib/mock/                     가짜 DB (DB 연동이 끝나면 지울 폴더)
    db.ts                       테이블·컬럼 이름은 스키마와 같다
    state.ts                    날짜 단계(schedule.ts 사용) + 내 트리 상태
    seed.ts                     가짜 사용자·친구 글·숲 나무 12그루
    ai.ts                       규칙 기반 검수·키워드 추출·첫 마디 추천
```

화면 ID(S-01, T-01 …)는 화면설계도와 같다.

## 화면 확인하기 (카카오 키·DB 없이)

```bash
npm install
npm run dev
```

1. http://localhost:3000 → "내 트리 만들기" → 로그인 화면 아래 **"개발용 가짜 로그인 (지민)"**
   가짜 친구 글 4개와 숲 나무 12그루가 같이 만들어진다.
2. 화면 왼쪽 가운데 **DEV** 버튼으로 날짜를 바꾼다: 작성 기간 / 대기실 / 이브 개봉 / 숲 닫힘
3. 친구 입장 글쓰기: 내 트리 링크(`/t/...`) → "개발용: 친구 입장으로 써보기"
4. 숲에서 가짜 유저 2명이 미리 나에게 별을 달아둬서, 그 사람에게 별을 달면 바로 매칭된다. 대화하면 자동 답장이 온다.

DEV 버튼과 가짜 로그인은 `npm run dev`에서만 보이고 배포 빌드에서는 안 보인다. 가짜 데이터를 지우려면 DEV → "가짜 데이터 초기화".

## 페이지별 담당과 DB 연동

각 `data.ts` 맨 위 `TODO(DB)` 주석에 바꿀 Supabase 쿼리를 적어뒀다. 화면 코드는 `data.ts`의 함수만 부르므로, 함수 이름과 돌려주는 모양을 유지하면 화면은 안 고쳐도 된다.

| 페이지    | 폴더       | data.ts 주요 함수                                             | 연동할 때                                                                                       |
| --------- | ---------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 친구 작성 | `t/[slug]` | `getTree`, `ensureAnonUser`, `saveOrnament`, `deleteOrnament` | `signInAnonymously()`, `ornaments` insert/update/delete, 검증은 `lib/validation.ts`             |
| 내 트리   | `tree`     | `getMyTree`, `chooseKeep`, `sendThanks`, `withdrawTree`       | 봉인 중엔 `my_ornament_count()`만. 개봉 후 `ornaments`(RLS가 approved만)                        |
| 대기실    | `waiting`  | (화면 안)                                                     | 접속자 수 → Realtime Presence                                                                   |
| 트리 심기 | `plant`    | `getPlantData`, `mockVerify`, `plantTree`                     | `planted_trees`, `forest_ornaments`. 본인인증은 서버 전용                                       |
| 숲        | `forest`   | `getForest`, `giveStar`, `getForestCount`                     | `planted_trees` + `forest_ornaments`, `stars` insert (매칭은 트리거). 다른 사람 위치는 Realtime |
| 대화      | `chat`     | `getRooms`, `getRoom`, `sendMessage`, `onMessage`             | **연동 완료.** `my_rooms()`, `get_match_room()`, `messages`, Realtime, `reports`/`blocks`       |

로그인 확인은 `useCurrentUser()`(`src/lib/auth/useCurrentUser.ts`)를 쓴다. 실제 카카오 로그인 세션을 확인하고(개발 환경에서는 가짜 로그인도 인정), 가짜 저장소에도 같은 사용자로 이어준다. 모든 `data.ts`가 Supabase로 바뀌면 서버 `page.tsx`의 `await requireKakaoUser("/경로")`로 옮기고 가짜 연결 부분을 지운다.

## 스키마에 없어서 정해야 하는 것

마이그레이션을 새 파일로 추가해야 한다(AGENTS.md "스키마 바꾸는 법"). 여러 사람이 쓰는 테이블이면 팀 채팅에 먼저 알린다.

| 기능                      | 쓰는 곳                      | 필요한 것                                                                      |
| ------------------------- | ---------------------------- | ------------------------------------------------------------------------------ |
| 추억으로 간직 선택        | `tree/data.ts` `chooseKeep`  | `trees`에 선택 저장 (예: `keep_choice`)                                        |
| 고마워요 보내기           | `tree/data.ts` `sendThanks`  | 저장 위치 + 친구에게 알리는 방법                                               |
| 숲 리포트                 | `tree/data.ts`               | 한 번이라도 심었는지 기록 (예: `ever_planted`)                                 |
| 숲 성별 필터              | `forest/data.ts`             | `user_verifications`는 본인만 읽을 수 있어서 `planted_trees`에 성별 컬럼 필요  |
| 비밀 오너먼트 단계적 공개 | `chat/data.ts`               | 완료: 대화 10마디마다 하나 (`secret_unlock_every()`), DB가 판단                |
| 신고·차단                 | `chat/data.ts`               | 완료: `reports`, `blocks`. 숲에서 차단한 사람 숨기기는 숲 담당 (`blocks` 참고) |
| 본인인증                  | `plant/data.ts` `mockVerify` | 실제 본인인증 연동 → 서버가 `user_verifications` 저장                          |

나무 위치·모양은 DB에 저장하지 않고 `tree_id`와 키워드로 계산한다(`forest/data.ts` `treePosition`).

## 도메인 규칙을 지킨 부분

- 질문은 `lib/questions.ts`의 4개(`question_key`), 나이대는 `age_band`(`'25-29'`), 찾는 상대는 `seeking_gender`(`male`/`female`/`any`)
- 일정은 `lib/schedule.ts`의 `getPhase()` (DEV 버튼은 개발용 덮어쓰기)
- 개봉 전에는 글 내용을 읽지 않고 개수만 쓴다. 친구에게는 개수도 보여주지 않는다
- 숲에서는 오너먼트 개수·받은 별 개수·사진을 보여주지 않는다
- AI는 친구 글을 새로 쓰지 않는다. 루돌프 추천과 첫 마디 도우미는 있는 글을 인용만 한다
- 색은 `globals.css` 토큰(`bg-forest`, `text-snow`, `bg-gold`, `text-berry`) + Tailwind

## 주의

- main에 합치면 Vercel이 자동 배포한다. DB 연동 전에는 배포된 사이트도 가짜 데이터로 보인다(가짜 로그인·DEV 버튼은 배포에서 숨겨져 있어서 로그인 화면은 카카오만 보인다). 연동 전까지는 이 점을 알고 합친다.
- 숲 화면은 `phaser`가 필요하다. `npm install`이면 같이 설치된다.
