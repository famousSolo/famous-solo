/** 친구가 답하는 질문형 롤링페이퍼 문항. key는 DB(ornaments.question_key)에 저장된다. */
export const QUESTIONS = [
  { key: "unexpected", text: "이 친구의 의외의 모습은?" },
  { key: "fun_together", text: "이 친구랑 하면 제일 재밌는 것은?" },
  { key: "recommend", text: "이 친구를 연애 상대로 추천하는 이유 한 줄" },
  { key: "free", text: "자유롭게 한마디" },
] as const;

export type QuestionKey = (typeof QUESTIONS)[number]["key"];

export const ANSWER_MAX_LENGTH = 300;

/** 숲에 트리를 심기 위한 최소 개봉 오너먼트 수 */
export const MIN_ORNAMENTS_TO_PLANT = 3;
