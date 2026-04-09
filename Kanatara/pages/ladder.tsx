import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExamPracticePanel, type ClientExam } from "../components/ExamPracticePanel";
import {
  type CoursePhaseDefinition,
  type CourseUnitDefinition,
  type HomeworkDefinition,
  type QuizQuestion,
  ladderCurriculum,
} from "../data/ladderCurriculum";
import { useAuthGuard } from "../hooks/useAuthGuard";
import {
  createDefaultStoredLadderState,
  defaultUnitProgress,
  sanitizeStoredLadderState,
  type ProgressState,
  type StoredLadderState,
  type UnitProgress,
} from "../lib/ladderState";

type UnitWithExam = CourseUnitDefinition & { exam?: ClientExam };

const LEGACY_STORAGE_KEY = "kanatara-ladder-progress-v2";
const LOCAL_CACHE_PREFIX = "kanatara-ladder-progress-cache-v4";

const createLocalCacheKey = (userKey: string) => `${LOCAL_CACHE_PREFIX}:${userKey}`;

const normalizeAnswer = (value: string) => value.trim().toLowerCase();

const isQuizQuestionComplete = (question: QuizQuestion, selectedAnswers: string[] | undefined) => {
  if (!selectedAnswers || selectedAnswers.length === 0) return false;
  if (question.type === "fill") {
    return selectedAnswers.some((entry) => entry.trim().length > 0);
  }
  return selectedAnswers.length > 0;
};

const isHomeworkReady = (homework: HomeworkDefinition, progress: UnitProgress | undefined) => {
  if (!progress) return false;
  if (homework.type === "recording" || homework.type === "pdf") {
    return Boolean(progress.uploadedFileName);
  }

  return (homework.quizQuestions ?? []).every((question) => {
    const selectedAnswers = progress.quizAnswers?.[question.id];
    if (!isQuizQuestionComplete(question, selectedAnswers)) return false;
    //if (question.type === "fill") {
      //return question.answer.some((answer) =>
        //selectedAnswers?.some((selected) => normalizeAnswer(selected) === normalizeAnswer(answer)),
      //);
    //}
    //const expected = [...question.answer].sort().join("|");
    //const actual = [...(selectedAnswers ?? [])].sort().join("|");
    //return expected === actual;
    return true;
  });
};

const buildExamUnit = (
  phaseId: string,
  exam: ClientExam,
  examMode: "full" | "choice-only",
): UnitWithExam => ({
  id: `${phaseId}-${exam.id}`,
  type: "exam",
  title: exam.title,
  description:
    examMode === "choice-only"
      ? "完成这套 TOPIK II 真题中的听力与阅读选择题，写作 51~54 放在后续写作阶段。"
      : "完成整套 TOPIK I 真题，系统会记录你的作答进度和得分。",
  examLevel: exam.meta?.level?.toUpperCase().includes("TOPIK II") ? "TOPIK II" : "TOPIK I",
  examMode,
  exam,
});

const LadderPage = () => {
  const { user, initializing } = useAuthGuard();
  const [examRecords, setExamRecords] = useState<ClientExam[]>([]);
  const [progress, setProgress] = useState<ProgressState>({});
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>(ladderCurriculum[0]?.id ?? "");
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">("loading");
  const [homeworkFiles, setHomeworkFiles] = useState<Record<string, File | null>>({});
  const [isResettingExam, setIsResettingExam] = useState(false);
  const [examPanelKey, setExamPanelKey] = useState(0);
  const setBypassAuth = (_enabled?: boolean) => undefined;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedRef = useRef<string>("");
  const lastCompletedUnitIdRef = useRef<string | null>(null);
  const completionSnapshotRef = useRef<Record<string, boolean>>({});

  const userId = user?.user_id ?? null;
  const userKey = user ? String(userId ?? user.email) : null;

  const persistPayload = useMemo<StoredLadderState>(
    () => ({
      progress,
      selectedPhaseId,
      selectedUnitId,
      updatedAt: new Date().toISOString(),
    }),
    [progress, selectedPhaseId, selectedUnitId],
  );

  useEffect(() => {
    const loadExams = async () => {
      try {
        const response = await fetch("/api/exams/list");
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message ?? "Failed to load exams");
        }
        setExamRecords(data.exams ?? []);
      } catch (error) {
        console.error("Failed to load exams:", error);
      }
    };

    void loadExams();
  }, []);

  useEffect(() => {
    if (!userKey) {
      const empty = createDefaultStoredLadderState();
      setProgress(empty.progress);
      setSelectedPhaseId(empty.selectedPhaseId);
      setSelectedUnitId(empty.selectedUnitId);
      setSaveStatus("idle");
      return;
    }

    let cancelled = false;
    setSaveStatus("loading");

    const cacheKey = createLocalCacheKey(userKey);
    const localFallback = () => {
      try {
        const cached = typeof window !== "undefined" ? window.localStorage.getItem(cacheKey) : null;
        if (cached) {
          return sanitizeStoredLadderState(JSON.parse(cached));
        }
        const legacy = typeof window !== "undefined" ? window.localStorage.getItem(LEGACY_STORAGE_KEY) : null;
        if (legacy) {
          return sanitizeStoredLadderState({
            ...createDefaultStoredLadderState(),
            progress: JSON.parse(legacy),
          });
        }
      } catch (error) {
        console.error("Failed to parse ladder cache:", error);
      }
      return createDefaultStoredLadderState();
    };

    const loadState = async () => {
      try {
        const response = await fetch("/api/ladder/progress", {
          headers: userId ? { "x-kanatara-user-id": String(userId) } : undefined,
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error("Failed to load ladder progress");
        }
        const data = await response.json();
        if (cancelled) return;
        const nextState = sanitizeStoredLadderState(data.state);
        setProgress(nextState.progress);
        setSelectedPhaseId(nextState.selectedPhaseId);
        setSelectedUnitId(nextState.selectedUnitId);
        lastSavedRef.current = JSON.stringify(nextState);
        window.localStorage.setItem(cacheKey, JSON.stringify(nextState));
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        setSaveStatus("idle");
      } catch (error) {
        console.error("Failed to load ladder progress:", error);
        if (cancelled) return;
        const fallback = localFallback();
        setProgress(fallback.progress);
        setSelectedPhaseId(fallback.selectedPhaseId);
        setSelectedUnitId(fallback.selectedUnitId);
        lastSavedRef.current = JSON.stringify(fallback);
        setSaveStatus("error");
      }
    };

    void loadState();

    return () => {
      cancelled = true;
    };
  }, [userId, userKey]);

  useEffect(() => {
    if (!userKey || saveStatus === "loading") return;
    const serialized = JSON.stringify(persistPayload);
    if (serialized === lastSavedRef.current) return;

    const cacheKey = createLocalCacheKey(userKey);
    window.localStorage.setItem(cacheKey, serialized);

    setSaveStatus("saving");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/ladder/progress", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(userId ? { "x-kanatara-user-id": String(userId) } : {}),
          },
          credentials: "include",
          body: JSON.stringify({ state: persistPayload }),
        });
        if (!response.ok) {
          throw new Error("Failed to save ladder progress");
        }
        lastSavedRef.current = serialized;
        setSaveStatus("saved");
        window.setTimeout(() => setSaveStatus((current) => (current === "saved" ? "idle" : current)), 1500);
      } catch (error) {
        console.error("Failed to save ladder progress:", error);
        setSaveStatus("error");
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [persistPayload, saveStatus, userId, userKey]);

  const phases = useMemo(() => {
    const getExamLevel = (exam: ClientExam) => {
      const raw = `${exam.meta?.level ?? ""} ${exam.title} ${exam.id}`.toUpperCase();
      return raw.includes("TOPIK II") ? "TOPIK II" : "TOPIK I";
    };

    const topik1Exams = examRecords.filter((exam) => getExamLevel(exam) === "TOPIK I");
    const topik2Exams = examRecords.filter((exam) => getExamLevel(exam) === "TOPIK II");

    return ladderCurriculum.map((phase) => {
      if (phase.id === "topik1-exams") {
        return { ...phase, units: topik1Exams.map((exam) => buildExamUnit(phase.id, exam, "full")) };
      }
      if (phase.id === "topik2-choice") {
        return { ...phase, units: topik2Exams.map((exam) => buildExamUnit(phase.id, exam, "choice-only")) };
      }
      return phase;
    });
  }, [examRecords]);

  const getUnitProgress = useCallback(
    (unitId: string) => progress[unitId] ?? defaultUnitProgress(),
    [progress],
  );

  const countCompletedUnits = useCallback(
    (phase: CoursePhaseDefinition) =>
      phase.units.filter((unit) => getUnitProgress(unit.id).homeworkCompleted).length,
    [getUnitProgress],
  );

  const isPhaseCompleted = useCallback(
    (phase: CoursePhaseDefinition) => {
      if (phase.units.length === 0) return false;
      const completedCount = countCompletedUnits(phase);
      if (phase.completionRule === "minimum-count") {
        return completedCount >= (phase.minimumCount ?? phase.units.length);
      }
      return completedCount === phase.units.length;
    },
    [countCompletedUnits],
  );

  const isPhaseUnlocked = useCallback(
    (phaseIndex: number) => {
      if (phaseIndex === 0) return true;
      return phases.slice(0, phaseIndex).every(isPhaseCompleted);
    },
    [isPhaseCompleted, phases],
  );

  const selectedPhase = phases.find((phase) => phase.id === selectedPhaseId) ?? phases[0];
  const selectedPhaseIndex = phases.findIndex((phase) => phase.id === selectedPhase?.id);

  const isUnitUnlocked = useCallback(
    (phase: CoursePhaseDefinition, unitIndex: number) => {
      const phaseIndex = phases.findIndex((entry) => entry.id === phase.id);
      if (!isPhaseUnlocked(phaseIndex)) return false;
      if (unitIndex === 0) return true;
      return getUnitProgress(phase.units[unitIndex - 1].id).homeworkCompleted;
    },
    [getUnitProgress, isPhaseUnlocked, phases],
  );

  const selectedUnit = (
    selectedPhase?.units.find((unit) => unit.id === selectedUnitId) ?? selectedPhase?.units[0] ?? null
  ) as UnitWithExam | null;

  useEffect(() => {
    if (!selectedPhase) return;
    const firstUnlocked = selectedPhase.units.find((unit, index) => isUnitUnlocked(selectedPhase, index));
    if (!firstUnlocked) {
      setSelectedUnitId("");
      return;
    }
    const currentIndex = selectedPhase.units.findIndex((unit) => unit.id === selectedUnitId);
    const currentUnlocked = currentIndex !== -1 && isUnitUnlocked(selectedPhase, currentIndex);
    if (!currentUnlocked) {
      setSelectedUnitId(firstUnlocked.id);
    }
  }, [isUnitUnlocked, selectedPhase, selectedUnitId]);

  useEffect(() => {
    if (!selectedPhase || !selectedUnitId) return;
    const currentProgress = getUnitProgress(selectedUnitId);
    const wasCompleted = completionSnapshotRef.current[selectedUnitId] ?? false;
    completionSnapshotRef.current[selectedUnitId] = currentProgress.homeworkCompleted;

    if (!currentProgress.homeworkCompleted) {
      lastCompletedUnitIdRef.current = null;
      return;
    }

    if (wasCompleted || lastCompletedUnitIdRef.current === selectedUnitId) {
      return;
    }

    lastCompletedUnitIdRef.current = selectedUnitId;
    const currentIndex = selectedPhase.units.findIndex((unit) => unit.id === selectedUnitId);
    if (currentIndex === -1) return;
    const nextUnit = selectedPhase.units[currentIndex + 1];
    if (nextUnit && isUnitUnlocked(selectedPhase, currentIndex + 1)) {
      setSelectedUnitId(nextUnit.id);
    }
  }, [getUnitProgress, isUnitUnlocked, selectedPhase, selectedUnitId]);

  const updateUnitProgress = useCallback((unitId: string, patch: Partial<UnitProgress>) => {
    setProgress((current) => ({
      ...current,
      [unitId]: {
        ...defaultUnitProgress(),
        ...current[unitId],
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const handleVideoTimeUpdate = (unit: UnitWithExam) => {
    if (!videoRef.current || !unit.minimumWatchRatio) return;
    const duration = videoRef.current.duration;
    if (!duration || Number.isNaN(duration)) return;
    const ratio = Math.min(videoRef.current.currentTime / duration, 1);
    const current = getUnitProgress(unit.id);
    if (ratio > current.watchRatio) {
      updateUnitProgress(unit.id, { watchRatio: ratio });
    }
  };

  const handleQuizAnswerChange = (
    unitId: string,
    question: QuizQuestion,
    value: string,
    checked?: boolean,
  ) => {
    const current = getUnitProgress(unitId);
    const answers = { ...(current.quizAnswers ?? {}) };

    if (question.type === "multiple") {
      const currentList = new Set(answers[question.id] ?? []);
      if (checked) {
        currentList.add(value);
      } else {
        currentList.delete(value);
      }
      answers[question.id] = Array.from(currentList);
    } else {
      answers[question.id] = [value];
    }

    updateUnitProgress(unitId, { quizAnswers: answers });
  };

  const handleHomeworkSubmit = (unit: UnitWithExam) => {
    const current = getUnitProgress(unit.id);
    const homework = unit.homework;
    if (!homework) return;

    if ((unit.minimumWatchRatio ?? 0) > current.watchRatio) {
      setStatusMessage("请先把视频看到要求进度，再提交作业。");
      videoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!isHomeworkReady(homework, current)) {
      setStatusMessage("作业还没完成，系统已经保留你当前填写的内容。");
      return;
    }

    updateUnitProgress(unit.id, {
      homeworkCompleted: true,
      completedAt: new Date().toISOString(),
    });
    setStatusMessage(`已完成：${unit.title}`);
  };

  const handleExamComplete = (unit: UnitWithExam, score?: { correct: number; total: number }) => {
    updateUnitProgress(unit.id, {
      homeworkCompleted: true,
      watchRatio: 1,
      completedAt: new Date().toISOString(),
    });
    setStatusMessage(
      score ? `已记录真题成绩：${score.correct}/${score.total}，并解锁后续内容。` : `已记录真题完成：${unit.title}`,
    );
  };

  const handleReviewComplete = (unit: UnitWithExam) => {
    updateUnitProgress(unit.id, {
      homeworkCompleted: true,
      watchRatio: 1,
      completedAt: new Date().toISOString(),
    });
    setStatusMessage("已记录老师批改完成。");
  };

  const handleFinalComplete = (unit: UnitWithExam) => {
    updateUnitProgress(unit.id, {
      homeworkCompleted: true,
      watchRatio: 1,
      completedAt: new Date().toISOString(),
    });
    setStatusMessage("课程流程已全部完成。");
  };

  const handleResetExam = async (unit: UnitWithExam) => {
    if (!unit.exam || !userId) return;
    if (!window.confirm("重新开始会清空当前试卷的作答记录，是否继续？")) {
      return;
    }

    setIsResettingExam(true);
    try {
      const response = await fetch(`/api/exam/session?examId=${encodeURIComponent(unit.exam.id)}`, {
        method: "DELETE",
        headers: { "x-kanatara-user-id": String(userId) },
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to reset exam session");
      }
      // 重置单元进度，让用户可以重新完成
      updateUnitProgress(unit.id, {
        homeworkCompleted: false,
        completedAt: undefined,
      });
      // 增加 key 值，强制重新挂载 ExamPracticePanel 组件
      setExamPanelKey((prev) => prev + 1);
      setStatusMessage(`已重置 ${unit.title}，可以重新开始考试。`);
    } catch (error) {
      console.error("Failed to reset exam session:", error);
      setStatusMessage("重置失败，请重试。");
    } finally {
      setIsResettingExam(false);
    }
  };

  if (initializing) {
    return <div className="flex min-h-screen items-center justify-center text-warm-text-sub/80">正在加载...</div>;
  }

  if (!user) {
    return null;
  }

  if (!user && typeof window === "undefined") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-warm-text-sub">请先登录后查看梯度学习页面。</p>
        <button onClick={() => setBypassAuth(true)} className="rounded-md bg-[#E2A946] px-4 py-2 text-sm text-white">
          开发模式继续
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF9F5] via-[#FFF7F0] to-[#FFF5EC]">
      <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        {/* --- Header --- */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-warm-text">梯度学习</h1>
            <p className="mt-2 text-sm text-warm-text-sub/60">当前账号会独立保存视频进度、作业提交、真题作答和阶段解锁状态。</p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3 text-sm" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
            <div className="flex items-center gap-2 text-warm-text-sub/70">
              <span className="inline-block h-2 w-2 rounded-full bg-[#E2A946]" />
              {user.email}
            </div>
            <div className="h-4 w-px bg-warm-peach/30" />
            <div className="text-warm-text-sub/50">
              {saveStatus === "loading"
                ? "正在恢复"
                : saveStatus === "saving"
                  ? "保存中..."
                  : saveStatus === "saved"
                    ? "✓ 已保存"
                    : saveStatus === "error"
                      ? "本地已缓存"
                      : "空闲"}
            </div>
          </div>
        </div>

        {statusMessage ? (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5 text-sm text-emerald-700" style={{ boxShadow: "0 2px 8px rgba(16,185,129,0.08)" }}>
            {statusMessage}
          </div>
        ) : null}

        {/* --- Stats Cards --- */}
        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-5" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
            <p className="text-xs font-medium uppercase tracking-wider text-warm-text-sub/50">已解锁阶段</p>
            <p className="mt-2 text-3xl font-bold text-warm-text">
              {phases.filter((_, index) => isPhaseUnlocked(index)).length}
              <span className="ml-1 text-lg font-normal text-warm-text-sub/40">/ {phases.length}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
            <p className="text-xs font-medium uppercase tracking-wider text-warm-text-sub/50">当前阶段完成</p>
            <p className="mt-2 text-3xl font-bold text-warm-text">
              {selectedPhase ? countCompletedUnits(selectedPhase) : 0}
              <span className="ml-1 text-lg font-normal text-warm-text-sub/40">
                / {selectedPhase?.completionRule === "minimum-count"
                  ? selectedPhase.minimumCount ?? selectedPhase.units.length
                  : selectedPhase?.units.length ?? 0}
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
            <p className="text-xs font-medium uppercase tracking-wider text-warm-text-sub/50">当前单元状态</p>
            <p className="mt-2 flex items-center gap-2">
              <span className={`inline-block h-2.5 w-2.5 rounded-full ${
                selectedUnit
                  ? getUnitProgress(selectedUnit.id).homeworkCompleted
                    ? "bg-emerald-400"
                    : "bg-[#E2A946]"
                  : "bg-warm-peach/40"
              }`} />
              <span className="text-sm font-semibold text-warm-text">
                {selectedUnit ? (getUnitProgress(selectedUnit.id).homeworkCompleted ? "已完成" : "进行中") : "未选择"}
              </span>
            </p>
          </div>
        </div>

        {/* --- Main Grid --- */}
        <div className="grid gap-8 lg:grid-cols-[300px,1fr]">
          {/* Sidebar - Phase List */}
          <aside className="space-y-3">
            <p className="mb-1 px-1 text-xs font-semibold uppercase tracking-widest text-warm-text-sub/40">学习阶段</p>
            {phases.map((phase, phaseIndex) => {
              const unlocked = isPhaseUnlocked(phaseIndex);
              const completedCount = countCompletedUnits(phase);
              const targetCount =
                phase.completionRule === "minimum-count" ? phase.minimumCount ?? phase.units.length : phase.units.length;
              const completed = isPhaseCompleted(phase);
              const isSelected = selectedPhaseId === phase.id;
              const pct = targetCount ? Math.min((completedCount / targetCount) * 100, 100) : 0;

              return (
                <button
                  key={phase.id}
                  disabled={!unlocked}
                  onClick={() => setSelectedPhaseId(phase.id)}
                  className={`group w-full rounded-2xl p-4 text-left transition-all duration-200 ${
                    isSelected
                      ? "bg-gradient-to-br from-[#E2A946] to-[#D49B38] text-white ring-2 ring-[#E2A946]/30"
                      : "bg-white text-warm-text hover:ring-2 hover:ring-warm-peach/30"
                  } ${!unlocked ? "cursor-not-allowed opacity-40" : ""}`}
                  style={isSelected ? { boxShadow: "0 8px 24px rgba(226,169,70,0.25)" } : { boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-sm font-bold">{phase.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isSelected
                        ? completed ? "bg-white/20" : "bg-white/20"
                        : completed ? "bg-emerald-100 text-emerald-600" : unlocked ? "bg-[#FFF5EE] text-[#E2A946]" : "bg-warm-peach/10 text-warm-text-sub/40"
                    }`}>
                      {completed ? "已完成" : unlocked ? "进行中" : "未解锁"}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${isSelected ? "text-white/70" : "text-warm-text-sub/50"}`}>
                    {phase.description.length > 40 ? phase.description.slice(0, 40) + "…" : phase.description}
                  </p>
                  <div className={`mt-3 h-1.5 overflow-hidden rounded-full ${isSelected ? "bg-white/20" : "bg-warm-peach/15"}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${isSelected ? "bg-white/80" : completed ? "bg-emerald-400" : "bg-[#E2A946]"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className={`mt-1.5 text-right text-[11px] font-medium ${isSelected ? "text-white/60" : "text-warm-text-sub/40"}`}>
                    {completedCount}/{targetCount}
                  </p>
                </button>
              );
            })}
          </aside>

          <main className="space-y-6">
            {/* Phase Header Card */}
            {selectedPhase ? (
              <section className="rounded-2xl bg-white p-6" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-warm-text">{selectedPhase.title}</h2>
                    <p className="mt-1 text-sm text-warm-text-sub/60">{selectedPhase.description}</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-[#FFF5EE] px-4 py-2 text-sm font-semibold text-[#E2A946]">
                    <span className="text-base">
                      {countCompletedUnits(selectedPhase)}/{selectedPhase.completionRule === "minimum-count"
                        ? selectedPhase.minimumCount ?? selectedPhase.units.length
                        : selectedPhase.units.length}
                    </span>
                    <span className="text-warm-text-sub/40 font-normal">完成</span>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Unit Cards Grid */}
            <section className="rounded-2xl bg-white p-6" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
              <h3 className="mb-5 text-base font-bold text-warm-text">当前阶段内容</h3>
              {!selectedPhase || selectedPhase.units.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-warm-peach/20 px-4 py-10 text-center text-sm text-warm-text-sub/50">
                  当前阶段还没有可用内容，请先确认 exams 文件夹下是否有试卷。
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {selectedPhase.units.map((unit, unitIndex) => {
                    const unlocked = isUnitUnlocked(selectedPhase, unitIndex);
                    const unitProgress = getUnitProgress(unit.id);
                    const active = selectedUnit?.id === unit.id;
                    const done = unitProgress.homeworkCompleted;
                    const progressWidth = unit.type === "video" ? unitProgress.watchRatio * 100 : done ? 100 : 0;

                    return (
                      <button
                        key={unit.id}
                        disabled={!unlocked}
                        onClick={() => setSelectedUnitId(unit.id)}
                        className={`group relative rounded-xl p-4 text-left transition-all duration-200 ${
                          active
                            ? "bg-gradient-to-br from-[#E2A946] to-[#D49B38] text-white ring-2 ring-[#E2A946]/20"
                            : "bg-[#FEFCF9] text-warm-text hover:bg-[#FFF8F0] hover:ring-2 hover:ring-warm-peach/30"
                        } ${!unlocked ? "cursor-not-allowed opacity-35" : ""}`}
                        style={active ? { boxShadow: "0 6px 20px rgba(226,169,70,0.2)" } : { boxShadow: "0 1px 4px rgba(0,0,0,0.03)" }}
                      >
                        <div className="mb-1.5 flex items-start justify-between gap-2">
                          <span className="text-sm font-bold leading-snug">{unit.title}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            active
                              ? "bg-white/20"
                              : done ? "bg-emerald-100 text-emerald-600" : unlocked ? "bg-[#FFF5EE] text-[#E2A946]" : "bg-warm-peach/10 text-warm-text-sub/30"
                          }`}>
                            {done ? "完成" : unlocked ? "待完成" : "锁定"}
                          </span>
                        </div>
                        <p className={`text-xs leading-relaxed ${active ? "text-white/65" : "text-warm-text-sub/45"}`}>{unit.description}</p>
                        <div className={`mt-3 h-1.5 overflow-hidden rounded-full ${active ? "bg-white/20" : "bg-warm-peach/12"}`}>
                          <div className={`h-full rounded-full transition-all duration-500 ${active ? "bg-white/80" : done ? "bg-emerald-400" : "bg-[#E2A946]"}`} style={{ width: `${progressWidth}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Unit Detail Panel */}
            {selectedUnit ? (
              <section className="rounded-2xl bg-white p-6" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
                <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-warm-text">{selectedUnit.title}</h3>
                    <p className="mt-1 text-sm text-warm-text-sub/60">{selectedUnit.description}</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-[#FFF5EE] px-4 py-2 text-sm font-semibold">
                    <span className={`inline-block h-2 w-2 rounded-full ${
                      getUnitProgress(selectedUnit.id).homeworkCompleted ? "bg-emerald-400" : "bg-[#E2A946]"
                    }`} />
                    <span className="text-warm-text-sub">
                      {selectedUnit.type === "video"
                        ? `观看进度 ${(getUnitProgress(selectedUnit.id).watchRatio * 100).toFixed(0)}%`
                        : getUnitProgress(selectedUnit.id).homeworkCompleted
                          ? "已完成"
                          : "待完成"}
                    </span>
                  </div>
                </div>

                {selectedUnit.type === "video" ? (
                  <div className="space-y-6">
                    <div className="overflow-hidden rounded-xl" style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}>
                      <video
                        key={selectedUnit.id}
                        ref={videoRef}
                        controls
                        className="aspect-video w-full bg-black"
                        onTimeUpdate={() => handleVideoTimeUpdate(selectedUnit)}
                      >
                        <source src={selectedUnit.videoUrl} type="video/mp4" />
                      </video>
                    </div>

                    <div className="rounded-xl bg-[#FEFAF6] p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-warm-text">课后作业</h4>
                          <p className="mt-1 text-xs text-warm-text-sub/60">看满要求进度后再提交，系统会自动锁住后续课程直到本节完成。</p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#E2A946]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                          {(getUnitProgress(selectedUnit.id).watchRatio * 100).toFixed(0)}% / {Math.round((selectedUnit.minimumWatchRatio ?? 0) * 100)}%
                        </span>
                      </div>

                      {getUnitProgress(selectedUnit.id).watchRatio < (selectedUnit.minimumWatchRatio ?? 0) ? (
                        <div className="rounded-xl border-2 border-dashed border-warm-peach/20 bg-white px-4 py-8 text-center text-sm text-warm-text-sub/50">
                          先把视频看到要求进度，再解锁作业。
                        </div>
                      ) : selectedUnit.homework ? (
                        <div className="space-y-4">
                          <div className="rounded-xl bg-white p-4" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.03)" }}>
                            <p className="font-bold text-sm text-warm-text">{selectedUnit.homework.title}</p>
                            <p className="mt-1 text-xs text-warm-text-sub/60">{selectedUnit.homework.description}</p>
                          </div>

                          {selectedUnit.homework.type === "recording" || selectedUnit.homework.type === "pdf" ? (
                            <div className="space-y-3">
                              <input
                                type="file"
                                accept={selectedUnit.homework.accept}
                                onChange={(event) => {
                                  const file = event.target.files?.[0] ?? null;
                                  setHomeworkFiles((current) => ({ ...current, [selectedUnit.id]: file }));
                                  updateUnitProgress(selectedUnit.id, { uploadedFileName: file?.name });
                                }}
                                className="block w-full rounded-xl border border-warm-peach/20 bg-white px-3 py-3 text-sm text-warm-text-sub focus:border-[#E2A946] focus:outline-none"
                              />
                              <p className="text-xs text-warm-text-sub/50">
                                当前文件：{homeworkFiles[selectedUnit.id]?.name ?? getUnitProgress(selectedUnit.id).uploadedFileName ?? "未选择"}
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {(selectedUnit.homework.quizQuestions ?? []).map((question) => (
                                <div key={question.id} className="rounded-xl bg-white p-4" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.03)" }}>
                                  <p className="font-semibold text-sm text-warm-text">{question.prompt}</p>
                                  {question.type === "fill" ? (
                                    <input
                                      type="text"
                                      value={getUnitProgress(selectedUnit.id).quizAnswers?.[question.id]?.[0] ?? ""}
                                      onChange={(event) => handleQuizAnswerChange(selectedUnit.id, question, event.target.value)}
                                      className="mt-3 w-full rounded-lg border border-warm-peach/20 bg-[#FEFCF9] px-3 py-2 text-sm focus:border-[#E2A946] focus:outline-none"
                                    />
                                  ) : (
                                    <div className="mt-3 space-y-2">
                                      {(question.options ?? []).map((option, optionIndex) => {
                                        const optionValue = String(optionIndex);
                                        const checked = (getUnitProgress(selectedUnit.id).quizAnswers?.[question.id] ?? []).includes(optionValue);

                                        return (
                                          <label key={optionValue} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                                            checked ? "border-[#E2A946]/40 bg-[#FFF5EE] text-warm-text" : "border-warm-peach/15 text-warm-text-sub hover:border-warm-peach/30"
                                          }`}>
                                            <input
                                              type={question.type === "single" ? "radio" : "checkbox"}
                                              name={`${selectedUnit.id}-${question.id}`}
                                              checked={checked}
                                              onChange={(event) => handleQuizAnswerChange(selectedUnit.id, question, optionValue, event.target.checked)}
                                              className="accent-[#E2A946]"
                                            />
                                            <span>{option}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            onClick={() => handleHomeworkSubmit(selectedUnit)}
                            className="rounded-xl bg-gradient-to-r from-[#E2A946] to-[#D49B38] px-6 py-3 text-sm font-bold text-white transition-all hover:shadow-lg active:scale-[0.98]"
                            style={{ boxShadow: "0 4px 14px rgba(226,169,70,0.3)" }}
                          >
                            提交作业
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {selectedUnit.type === "exam" && selectedUnit.exam ? (
                  <div className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="rounded-xl bg-[#FFF5EE] p-4 text-center">
                        <p className="text-xs text-warm-text-sub/50">级别</p>
                        <p className="mt-1 text-sm font-bold text-warm-text">{selectedUnit.examLevel}</p>
                      </div>
                      <div className="rounded-xl bg-[#FFF5EE] p-4 text-center">
                        <p className="text-xs text-warm-text-sub/50">音频</p>
                        <p className="mt-1 text-sm font-bold text-warm-text">{selectedUnit.exam.audioFiles.length} 个</p>
                      </div>
                      <div className="rounded-xl bg-[#FFF5EE] p-4 text-center">
                        <p className="text-xs text-warm-text-sub/50">题目</p>
                        <p className="mt-1 text-sm font-bold text-warm-text">{selectedUnit.exam.answerKey.length} 题</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FEFAF6] p-4 text-sm text-warm-text-sub/60">
                      真题模块已直接嵌入梯度流程。你可以中途离开，回来后继续作答。
                    </div>

                    <ExamPracticePanel
                      key={`${selectedUnit.id}-${examPanelKey}`}
                      exams={[selectedUnit.exam]}
                      initialExamId={selectedUnit.exam.id}
                      embedded
                      hideExamPicker
                      userId={userId ?? undefined}
                      onExamSubmitted={({ score }) => handleExamComplete(selectedUnit, score)}
                    />

                    <div className="flex flex-wrap gap-3">
                      {selectedUnit.exam.pdfUrl ? (
                        <a
                          href={selectedUnit.exam.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-warm-peach/20 bg-white px-5 py-2.5 text-sm font-medium text-warm-text-sub transition-colors hover:border-warm-peach/40"
                        >
                          单独打开试卷 PDF
                        </a>
                      ) : null}
                      <button 
                        onClick={() => handleResetExam(selectedUnit)} 
                        disabled={isResettingExam}
                        className="rounded-xl border border-warm-peach/30 bg-white px-5 py-2.5 text-sm font-semibold text-warm-text transition-colors hover:bg-warm-peach/10 disabled:opacity-50"
                      >
                        {isResettingExam ? "重置中..." : "重新开始考试"}
                      </button>
                      {!getUnitProgress(selectedUnit.id).homeworkCompleted ? (
                        <button onClick={() => handleExamComplete(selectedUnit)} className="rounded-xl bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-600 transition-colors hover:bg-emerald-100">
                          手动标记本套完成
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {selectedUnit.type === "review" ? (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-[#FEFAF6] p-5 text-sm text-warm-text-sub/60">
                      当前节点用于承接老师批改作文。现在先保留流程位置，你拿到老师反馈后可以手动确认完成。
                    </div>
                    <button
                      onClick={() => handleReviewComplete(selectedUnit)}
                      className="rounded-xl bg-gradient-to-r from-[#E2A946] to-[#D49B38] px-6 py-3 text-sm font-bold text-white transition-all hover:shadow-lg active:scale-[0.98]"
                      style={{ boxShadow: "0 4px 14px rgba(226,169,70,0.3)" }}
                    >
                      已收到老师批改
                    </button>
                  </div>
                ) : null}

                {selectedUnit.type === "complete" ? (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-emerald-50/80 p-5 text-sm text-emerald-700">
                      所有流程节点已完成配置，点击下方按钮后会把课程状态标记为完成。
                    </div>
                    <button
                      onClick={() => handleFinalComplete(selectedUnit)}
                      className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 text-sm font-bold text-white transition-all hover:shadow-lg active:scale-[0.98]"
                      style={{ boxShadow: "0 4px 14px rgba(16,185,129,0.3)" }}
                    >
                      标记课程完成
                    </button>
                  </div>
                ) : null}
              </section>
            ) : null}

            {selectedPhaseIndex > -1 && selectedPhase?.id === "topik1-exams" ? (
              <section className="rounded-2xl bg-amber-50/80 p-5 text-sm text-amber-700" style={{ boxShadow: "0 2px 8px rgba(217,119,6,0.06)" }}>
                当前阶段的解锁规则是至少完成 5 套 TOPIK I 真题。达到 5 套后，中级阶段会自动解锁。
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
};

export default LadderPage;
