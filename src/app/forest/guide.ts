/**
 * AI 루돌프: "웃기고 요리 잘하는 서울 사람" → 추천 나무 + 추천 이유.
 * 프로토타입은 규칙 기반. 나중에 이 함수만 서버 LLM 호출로 바꾸면 된다 (입력·출력 모양 유지).
 * 도메인 규칙: 친구 글을 새로 지어내지 않는다. 있는 글을 인용만 한다.
 */
import { KEYWORDS } from "@/lib/mock/ai";
import type { AgeBand, Gender } from "@/lib/mock/db";
import type { ForestTree } from "./data";

export type GuideResult = {
  treeId: string;
  nickname: string;
  keywords: string[];
  reason: string;
  quote: string;
};

const REGIONS = [
  "서울",
  "경기",
  "인천",
  "부산",
  "대구",
  "대전",
  "광주",
  "울산",
  "세종",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
];
const STOP = new Set([
  "사람",
  "친구",
  "나무",
  "찾아",
  "찾아줘",
  "보여줘",
  "추천",
  "해줘",
  "좋은",
  "있는",
  "그런",
  "같은",
  "정도",
  "조금",
  "너무",
  "진짜",
  "좋아",
  "좋아해",
  "잘하",
  "싫어",
  "아무나",
  "아무",
  "누구",
  "많이",
  "사는",
  "살아",
]);
const PARTICLE =
  /(이랑|하고|이고|이며|에서|으로|하는|한|인|은|는|이|가|을|를|고|과|와|도|의|에|로|게)$/;

function parse(query: string) {
  const q = query.replace(/\s+/g, " ").trim();
  const keywords = Object.entries(KEYWORDS)
    .filter(([kw, stems]) => q.includes(kw.split(" ")[0]) || stems.some((s) => q.includes(s)))
    .map(([kw]) => kw);
  const regions = REGIONS.filter((r) => q.includes(r));
  const ages: AgeBand[] = [];
  if (/20대\s*초반/.test(q)) ages.push("20-24");
  else if (/20대\s*(중반|후반)/.test(q)) ages.push("25-29");
  else if (/20대/.test(q)) ages.push("20-24", "25-29");
  if (/30대\s*초반/.test(q)) ages.push("30-34");
  else if (/30대\s*(중반|후반)/.test(q)) ages.push("35-39");
  else if (/30대/.test(q)) ages.push("30-34", "35-39");
  if (/40대/.test(q)) ages.push("40+");
  let gender: Gender | "" = "";
  if (/남자|남성|남친/.test(q)) gender = "male";
  if (/여자|여성|여친/.test(q)) gender = "female";
  const used = [...keywords.flatMap((k) => [k, ...KEYWORDS[k]]), ...regions];
  // 단어마다 [원래, 조사 1번 뗀, 2번 뗀] 형태로 롤링페이퍼 본문에서 찾음 ("고양이"가 "고양"으로 잘리지 않게)
  const words = q
    .split(" ")
    .map((w) => {
      const a = w.replace(PARTICLE, "");
      return [...new Set([w, a, a.replace(PARTICLE, "")])];
    })
    .filter((forms) => {
      const w = forms[forms.length - 1];
      return (
        w.length >= 2 &&
        !forms.some((x) => STOP.has(x)) &&
        !used.some((u) => w.includes(u) || u.includes(w)) &&
        !/^[234]0대/.test(w) &&
        !/남자|여자|남성|여성/.test(w)
      );
    });
  return { keywords, regions, ages, gender, words };
}

export function recommend(query: string, trees: ForestTree[], defaultGender: Gender | "") {
  const c = parse(query);
  const gender = c.gender || defaultGender;
  const understood =
    c.keywords.length + c.regions.length + c.ages.length + c.words.length + (c.gender ? 1 : 0);
  const results: GuideResult[] = trees
    .filter((t) => !t.mine && (!gender || t.gender === gender))
    .map((t) => {
      let score = 0;
      const reasons: string[] = [];
      const kwHit = c.keywords.filter((k) => t.keywords.includes(k));
      if (kwHit.length) {
        score += kwHit.length * 3;
        reasons.push(`친구들이 '${kwHit.join("', '")}'이라고 했어요`);
      }
      if (c.regions.includes(t.region)) {
        score += 2;
        reasons.push(`${t.region}에 살아요`);
      }
      if (c.ages.includes(t.ageBand)) {
        score += 2;
        reasons.push(`${t.ageBand}세`);
      }
      const texts = t.ornaments.map((o) => o.answer);
      const wordHit = c.words
        .map((forms) =>
          forms.filter((x) => x.length >= 2).find((x) => texts.some((a) => a.includes(x))),
        )
        .find(Boolean);
      if (wordHit) {
        score += 2;
        reasons.push(`롤링페이퍼에 '${wordHit}' 이야기가 있어요`);
      }
      const quote = texts.find(
        (a) =>
          (wordHit && a.includes(wordHit)) ||
          c.keywords.some((k) => KEYWORDS[k].some((s) => a.includes(s))),
      );
      return {
        score,
        r: {
          treeId: t.treeId,
          nickname: t.nickname,
          keywords: t.keywords,
          reason: reasons.join(" · "),
          quote: quote ? (quote.length > 22 ? quote.slice(0, 22) + "…" : quote) : "",
        },
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.r);

  let reply: string;
  if (!understood)
    reply = '음… 어떤 사람인지 조금만 더 알려줄래요? "다정하고 웃긴 사람", "서울 사는 20대"처럼요!';
  else if (!results.length) reply = "지금 숲에는 딱 맞는 나무가 없어요. 조건을 조금 넓혀볼까요?";
  else {
    const want = [...c.keywords, ...c.regions, ...c.words.map((f) => f[0])].slice(0, 3).join(", ");
    reply = `${want ? `'${want}'` : "그런"} 나무를 ${results.length}그루 찾았어요! 제가 앞장설게요 🦌`;
  }
  return { reply, results };
}
