import { ladderCurriculum } from "../data/ladderCurriculum";

export type UnitProgress = {
  watchRatio: number;
  homeworkCompleted: boolean;
  uploadedFileName?: string;
  quizAnswers?: Record<string, string[]>;
  updatedAt?: string;
  completedAt?: string;
};

export type ProgressState = Record<string, UnitProgress>;

export type StoredLadderState = {
  progress: ProgressState;
  selectedPhaseId: string;
  selectedUnitId: string;
  updatedAt: string;
};

export const defaultUnitProgress = (): UnitProgress => ({
  watchRatio: 0,
  homeworkCompleted: false,
  quizAnswers: {},
});

export const createDefaultStoredLadderState = (): StoredLadderState => ({
  progress: {},
  selectedPhaseId: ladderCurriculum[0]?.id ?? "",
  selectedUnitId: "",
  updatedAt: new Date().toISOString(),
});

const sanitizeQuizAnswers = (value: unknown) => {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, answers]) => [
      key,
      Array.isArray(answers)
        ? answers.filter((entry): entry is string => typeof entry === "string")
        : [],
    ]),
  ) as Record<string, string[]>;
};

const sanitizeUnitProgress = (value: unknown): UnitProgress => {
  const fallback = defaultUnitProgress();

  if (!value || typeof value !== "object") {
    return fallback;
  }

  const unit = value as Partial<UnitProgress>;
  return {
    watchRatio:
      typeof unit.watchRatio === "number" && Number.isFinite(unit.watchRatio)
        ? Math.min(Math.max(unit.watchRatio, 0), 1)
        : 0,
    homeworkCompleted: Boolean(unit.homeworkCompleted),
    uploadedFileName: typeof unit.uploadedFileName === "string" ? unit.uploadedFileName : undefined,
    quizAnswers: sanitizeQuizAnswers(unit.quizAnswers),
    updatedAt: typeof unit.updatedAt === "string" ? unit.updatedAt : undefined,
    completedAt: typeof unit.completedAt === "string" ? unit.completedAt : undefined,
  };
};

export const sanitizeStoredLadderState = (value: unknown): StoredLadderState => {
  const fallback = createDefaultStoredLadderState();

  if (!value || typeof value !== "object") {
    return fallback;
  }

  const state = value as Partial<StoredLadderState>;
  const progressSource = state.progress && typeof state.progress === "object" ? state.progress : {};
  const progress = Object.fromEntries(
    Object.entries(progressSource).map(([unitId, unitProgress]) => [unitId, sanitizeUnitProgress(unitProgress)]),
  ) as ProgressState;

  return {
    progress,
    selectedPhaseId:
      typeof state.selectedPhaseId === "string" && state.selectedPhaseId.trim()
        ? state.selectedPhaseId
        : fallback.selectedPhaseId,
    selectedUnitId: typeof state.selectedUnitId === "string" ? state.selectedUnitId : "",
    updatedAt:
      typeof state.updatedAt === "string" && state.updatedAt.trim() ? state.updatedAt : fallback.updatedAt,
  };
};
