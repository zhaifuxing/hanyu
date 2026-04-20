export type ExamScore = {
  correct: number;
  total: number;
};

export type ExamHistoryEntry = {
  score: ExamScore;
  submittedAt: string;
  elapsedSeconds: number;
};

export type StoredExamSession = {
  examId: string;
  started: boolean;
  currentTrackIndex: number;
  currentQuestionIndex: number;
  userAnswers: Record<string, number | null>;
  score: ExamScore | null;
  updatedAt: string;
  /** 是否跳过听力 */
  skipListening: boolean;
  /** 考试开始时间戳 */
  startedAt: string | null;
  /** 交卷时间戳 */
  submittedAt: string | null;
  /** 本次用时（秒） */
  elapsedSeconds: number;
  /** 历史成绩记录 */
  history: ExamHistoryEntry[];
};

export const createDefaultExamSession = (examId: string): StoredExamSession => ({
  examId,
  started: false,
  currentTrackIndex: 0,
  currentQuestionIndex: 0,
  userAnswers: {},
  score: null,
  updatedAt: new Date().toISOString(),
  skipListening: false,
  startedAt: null,
  submittedAt: null,
  elapsedSeconds: 0,
  history: [],
});

const sanitizeAnswers = (value: unknown) => {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, answer]) => {
      if (answer === null) {
        return [key, null];
      }
      if (typeof answer === "number" && Number.isFinite(answer)) {
        return [key, answer];
      }
      return [key, null];
    }),
  ) as Record<string, number | null>;
};

export const sanitizeExamSession = (examId: string, value: unknown): StoredExamSession => {
  const fallback = createDefaultExamSession(examId);

  if (!value || typeof value !== "object") {
    return fallback;
  }

  const session = value as Partial<StoredExamSession>;
  const score =
    session.score &&
    typeof session.score.correct === "number" &&
    typeof session.score.total === "number"
      ? {
          correct: Math.max(0, Math.floor(session.score.correct)),
          total: Math.max(0, Math.floor(session.score.total)),
        }
      : null;

  return {
    examId,
    started: Boolean(session.started),
    currentTrackIndex:
      typeof session.currentTrackIndex === "number" && Number.isFinite(session.currentTrackIndex)
        ? Math.max(0, Math.floor(session.currentTrackIndex))
        : 0,
    currentQuestionIndex:
      typeof session.currentQuestionIndex === "number" && Number.isFinite(session.currentQuestionIndex)
        ? Math.max(0, Math.floor(session.currentQuestionIndex))
        : 0,
    userAnswers: sanitizeAnswers(session.userAnswers),
    score,
    updatedAt:
      typeof session.updatedAt === "string" && session.updatedAt.trim()
        ? session.updatedAt
        : fallback.updatedAt,
  };
};
