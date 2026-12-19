import { z } from "zod";
import { ANSWER_MAX_LENGTH, QUESTIONS } from "./questions";

const questionKeys = QUESTIONS.map((q) => q.key) as [string, ...string[]];

export const ornamentInput = z.object({
  treeSlug: z.string().min(1),
  authorNickname: z.string().trim().min(1).max(20),
  questionKey: z.enum(questionKeys),
  answer: z.string().trim().min(1).max(ANSWER_MAX_LENGTH),
  cupidStamp: z.boolean().default(false),
  isSecret: z.boolean().default(false),
});

export type OrnamentInput = z.infer<typeof ornamentInput>;
