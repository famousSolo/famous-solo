/**
 * 규칙 기반 "AI" (프로토타입). 실제 서비스에서는 서버에서 LLM으로 바꿀 자리.
 * 도메인 규칙: 친구가 쓴 글을 AI가 대신 쓰지 않는다. 검수·키워드 추출·추천에만 쓴다.
 */
export const KEYWORDS: Record<string, string[]> = {
  다정함: ["다정", "따뜻", "배려", "친절", "착하", "착해", "상냥"],
  웃김: ["웃기", "웃겨", "웃음", "재밌", "유머", "개그", "드립"],
  "요리 잘함": ["요리", "음식", "맛있", "베이킹", "레시피", "밥"],
  성실함: ["성실", "부지런", "책임감", "꾸준"],
  활발함: ["활발", "에너지", "밝", "텐션", "외향"],
  차분함: ["차분", "조용", "침착", "진중", "어른스"],
  센스있음: ["센스", "눈치", "감각", "패션", "스타일"],
  든든함: ["든든", "믿음", "의지", "듬직", "기대"],
  취미부자: ["운동", "여행", "게임", "음악", "영화", "독서", "캠핑", "등산"],
};

export type TreeDeco = "lights" | "sparkle" | "fruit" | "ribbon" | "snow";
export type TreeStyle = { color: number; deco: TreeDeco };
const STYLE: Record<string, TreeStyle> = {
  다정함: { color: 0x3f8f5a, deco: "lights" },
  웃김: { color: 0x2f9e8f, deco: "sparkle" },
  "요리 잘함": { color: 0x4f8a3a, deco: "fruit" },
  성실함: { color: 0x2e6e4e, deco: "ribbon" },
  활발함: { color: 0x5fae4a, deco: "sparkle" },
  차분함: { color: 0x2d5a6e, deco: "snow" },
  센스있음: { color: 0x3a7d6b, deco: "ribbon" },
  든든함: { color: 0x2b5e3b, deco: "lights" },
  취미부자: { color: 0x4a9a6a, deco: "fruit" },
};

const BAD = [
  "씨발",
  "시발",
  "병신",
  "개새",
  "좆",
  "꺼져",
  "죽어",
  "ㅅㅂ",
  "ㅂㅅ",
  "미친놈",
  "미친년",
];
const SCAM = [
  "카톡아이디",
  "카톡id",
  "텔레그램",
  "라인아이디",
  "송금",
  "입금",
  "계좌",
  "투자",
  "코인",
  "대출",
];

/** 욕설·비방 검수 (실제는 서버에서 moderation_status 갱신) */
export const isAbusive = (t: string) => BAD.some((w) => t.includes(w));
/** 로맨스 스캠 의심 문구 */
export const hasScam = (t: string) => {
  const s = t.replace(/\s/g, "").toLowerCase();
  return SCAM.some((w) => s.includes(w));
};
/** 연락처·이메일·학교·회사명 가리기 */
export const maskPII = (t: string) =>
  t
    .replace(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, "***-****-****")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "***@***")
    .replace(/[가-힣A-Za-z0-9]+(대학교|고등학교|중학교|초등학교|대학|고)(?=[\s,.!]|$)/g, "○○$1")
    .replace(/[가-힣A-Za-z0-9]+(전자|그룹|은행|주식회사|컴퍼니)(?=[\s,.!]|$)/g, "○○$1");

/** 친구들의 글에서 성격 키워드 최대 3개 (planted_trees.keywords) */
export function extractKeywords(texts: string[]) {
  const score: Record<string, number> = {};
  for (const t of texts)
    for (const [kw, stems] of Object.entries(KEYWORDS))
      if (stems.some((s) => t.includes(s))) score[kw] = (score[kw] ?? 0) + 1;
  const top = Object.entries(score)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);
  return top.length ? top : ["궁금한 사람"];
}

/** 키워드 → 숲에서 보이는 나무 모양 */
export const treeStyle = (keywords: string[]): TreeStyle =>
  STYLE[keywords[0]] ?? { color: 0x3b7a50, deco: "snow" };

/** 첫 마디 도우미: 상대 롤링페이퍼 한 문장을 질문으로 (글을 새로 지어내지 않음) */
export function icebreakers(answers: string[]) {
  const forms = [
    (s: string) => `친구분들이 "${s}"래요. 진짜예요?`,
    (s: string) => `"${s}" 이 얘기 너무 궁금한데 더 들려줄 수 있어요?`,
    (s: string) => `롤링페이퍼에서 "${s}" 보고 웃었어요 ㅋㅋ 무슨 일이었어요?`,
  ];
  return answers
    .slice(0, 3)
    .map((a, i) => forms[i % forms.length](a.length > 24 ? a.slice(0, 24) + "…" : a));
}
