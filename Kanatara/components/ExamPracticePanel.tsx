import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ExamScore, StoredExamSession } from "../lib/examSession";

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};
export type ClientExam = {
  id: string;
  title: string;
  pdfUrl: string | null;
  answerUrl: string | null;
  audioFiles: { name: string; url: string }[];
  answerKey: {
    questionNumber: number;
    answer: number;
    points?: number | null;
    section?: string | null;
  }[];
  meta: {
    year?: string;
    session?: string;
    level?: string;
    type?: string;
  } | null;
};

type ClientQuestion = ClientExam["answerKey"][number] & { answerKeyId: string };

type ExamPracticePanelProps = {
  exams: ClientExam[];
  initialExamId?: string;
  embedded?: boolean;
  hideExamPicker?: boolean;
  userId?: number;
  onExamSubmitted?: (payload: { examId: string; score: ExamScore; answeredCount: number }) => void;
  onReset?: () => void;
};

const createDefaultSession = (examId: string): StoredExamSession => ({
  examId,
  started: false,
  currentTrackIndex: 0,
  currentQuestionIndex: 0,
  userAnswers: {},
  score: null,
  updatedAt: new Date().toISOString(),
});

const createStartedSession = (examId: string): StoredExamSession => ({
  ...createDefaultSession(examId),
  started: true,
});

export const ExamPracticePanel = ({
  exams,
  initialExamId,
  embedded = false,
  hideExamPicker = false,
  userId,
  onExamSubmitted,
  onReset,
}: ExamPracticePanelProps) => {
  const router = useRouter();
  const [selectedExamId, setSelectedExamId] = useState(initialExamId ?? exams[0]?.id ?? "");
  const [session, setSession] = useState<StoredExamSession>(createDefaultSession(selectedExamId));
  const [penEnabled, setPenEnabled] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">("idle");
  const [isResetting, setIsResetting] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (session.started && !session.score) {
      if (session.startedAt) {
        const start = new Date(session.startedAt).getTime();
        const interval = setInterval(() => {
          setElapsed(Math.floor((Date.now() - start) / 1000));
        }, 1000);
        return () => clearInterval(interval);
      }
    } else if (session.elapsedSeconds) {
      setElapsed(session.elapsedSeconds);
    } else {
      setElapsed(0);
    }
  }, [session.started, session.score, session.startedAt, session.elapsedSeconds]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const strokesRef = useRef<{ points: { x: number; y: number }[] }[]>([]);
  const loadedExamIdRef = useRef<string>("");
  const lastSavedSessionRef = useRef<string>("");

  const currentExam = useMemo(
    () => exams.find((exam) => exam.id === selectedExamId),
    [exams, selectedExamId],
  );

  const questions = useMemo<ClientQuestion[]>(
    () =>
      (currentExam?.answerKey ?? [])
        .filter((item) => Number.isFinite(item.answer))
        .map((item, index) => ({
          ...item,
          answerKeyId: `${item.section ?? "section"}-${item.questionNumber}-${index}`,
        })),
    [currentExam],
  );

  const totalQuestions = questions.length;
  const answeredCount = questions.filter(
    (question) => session.userAnswers[question.answerKeyId] !== null && session.userAnswers[question.answerKeyId] !== undefined,
  ).length;
  const currentQuestion =
    totalQuestions > 0 ? questions[Math.min(session.currentQuestionIndex, totalQuestions - 1)] : null;
  const canRestartExam = !embedded && Boolean(currentExam) && (session.started || answeredCount > 0 || Boolean(session.score));

  const results = useMemo(
    () =>
      questions.map((question) => {
        const userAnswer = session.userAnswers[question.answerKeyId];
        const correct = userAnswer === question.answer;
        return { ...question, userAnswer, correct };
      }),
    [questions, session.userAnswers],
  );

  const metaText = currentExam?.meta
    ? [currentExam.meta.year, currentExam.meta.session, currentExam.meta.level, currentExam.meta.type]
        .filter(Boolean)
        .join(" · ")
    : null;

  const updateSession = useCallback((patch: Partial<StoredExamSession>) => {
    setSession((current) => ({
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#e11d48";
    context.lineWidth = 2;
    context.lineCap = "round";

    strokesRef.current.forEach((stroke) => {
      if (!stroke.points.length) return;
      context.beginPath();
      stroke.points.forEach((point, index) => {
        if (index === 0) {
          context.moveTo(point.x, point.y);
        } else {
          context.lineTo(point.x, point.y);
        }
      });
      context.stroke();
    });
  }, []);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = viewerRef.current;
    if (!canvas || !container) return;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    redrawCanvas();
  }, [redrawCanvas]);

  const clearAnnotations = useCallback(() => {
    strokesRef.current = [];
    setStrokeCount(0);
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    syncCanvasSize();
    const handler = () => syncCanvasSize();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [syncCanvasSize]);

  useEffect(() => {
    if (initialExamId && exams.some((exam) => exam.id === initialExamId)) {
      setSelectedExamId(initialExamId);
      return;
    }
    if (!router.isReady || embedded) return;
    const examFromQuery = typeof router.query.exam === "string" ? router.query.exam : "";
    if (examFromQuery && exams.some((exam) => exam.id === examFromQuery)) {
      setSelectedExamId(examFromQuery);
    }
  }, [embedded, exams, initialExamId, router.isReady, router.query.exam]);

  useEffect(() => {
    if (!selectedExamId) return;

    let cancelled = false;
    setSessionStatus("loading");
    clearAnnotations();
    setPenEnabled(false);
    setSaveMessage(null);
    audioRef.current?.pause();

    const loadSession = async () => {
      try {
        const response = await fetch(`/api/exam/session?examId=${encodeURIComponent(selectedExamId)}`, {
          headers: userId ? { "x-kanatara-user-id": String(userId) } : undefined,
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error("Failed to load exam session");
        }
        const data = await response.json();
        if (cancelled) return;
        const nextSession = (data.session ?? createDefaultSession(selectedExamId)) as StoredExamSession;
        loadedExamIdRef.current = selectedExamId;
        lastSavedSessionRef.current = JSON.stringify(nextSession);
        setSession(nextSession);
        setSessionStatus("idle");
      } catch (error) {
        console.error("Failed to load exam session:", error);
        if (cancelled) return;
        const fallback = createDefaultSession(selectedExamId);
        loadedExamIdRef.current = selectedExamId;
        lastSavedSessionRef.current = JSON.stringify(fallback);
        setSession(fallback);
        setSessionStatus("error");
      }
    };

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, [clearAnnotations, selectedExamId, userId]);

  useEffect(() => {
    const tracks = currentExam?.audioFiles ?? [];
    const audio = audioRef.current;
    if (!audio) return;

    if (!tracks.length) {
      audio.removeAttribute("src");
      return;
    }

    const safeIndex = Math.min(session.currentTrackIndex, tracks.length - 1);
    if (safeIndex !== session.currentTrackIndex) {
      updateSession({ currentTrackIndex: safeIndex });
      return;
    }

    audio.src = tracks[safeIndex].url;
    audio.load();

    if (!session.started || session.score) {
      audio.pause();
      if (!session.score) audio.currentTime = 0;
      return;
    }
  }, [currentExam, session.currentTrackIndex, session.score, session.started, updateSession]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    [],
  );

  useEffect(() => {
    if (!selectedExamId || loadedExamIdRef.current !== selectedExamId) return;
    const serialized = JSON.stringify(session);
    if (serialized === lastSavedSessionRef.current) return;

    setSessionStatus("saving");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/exam/session?examId=${encodeURIComponent(selectedExamId)}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(userId ? { "x-kanatara-user-id": String(userId) } : {}),
          },
          credentials: "include",
          body: JSON.stringify({ session }),
        });
        if (!response.ok) {
          throw new Error("Failed to save exam session");
        }
        lastSavedSessionRef.current = serialized;
        setSessionStatus("saved");
        window.setTimeout(() => setSessionStatus((current) => (current === "saved" ? "idle" : current)), 1500);
      } catch (error) {
        console.error("Failed to save exam session:", error);
        setSessionStatus("error");
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [selectedExamId, session, userId]);

  const handleStartExam = () => {
    if (!currentExam) return;
    clearAnnotations();
    setPenEnabled(false);
    setSaveMessage(null);
    const newSession = createStartedSession(currentExam.id);
    newSession.startedAt = new Date().toISOString();
    newSession.skipListening = session.skipListening;
    setSession(newSession);
  };

  const handleSubmit = () => {
    if (!session.started || !totalQuestions) return;
    audioRef.current?.pause();
    const score = questions.reduce(
      (currentScore, question) => {
        const userAnswer = session.userAnswers[question.answerKeyId];
        return {
          correct: currentScore.correct + (userAnswer === question.answer ? 1 : 0),
          total: totalQuestions,
        };
      },
      { correct: 0, total: totalQuestions },
    );
    const submittedAt = new Date().toISOString();
    let elapsedSeconds = 0;
    if (session.startedAt) {
      elapsedSeconds = Math.floor((new Date(submittedAt).getTime() - new Date(session.startedAt).getTime()) / 1000);
    }
    const history = [...(session.history || [])];
    if (score) {
      history.push({ score, submittedAt, elapsedSeconds });
    }
    updateSession({ score, submittedAt, elapsedSeconds, history });
    onExamSubmitted?.({ examId: selectedExamId, score, answeredCount });
  };

  const handlePrimaryAction = () => {
    if (!session.started) {
      handleStartExam();
    } else {
      handleSubmit();
    }
  };

  const handleRestartExam = async () => {
    if (!currentExam || !selectedExamId || isResetting) return;
    if (!window.confirm("重新开始会清空当前试卷的作答记录，是否继续？")) {
      return;
    }

    audioRef.current?.pause();
    clearAnnotations();
    setPenEnabled(false);
    setSaveMessage(null);
    setIsResetting(true);

    try {
      const response = await fetch(`/api/exam/session?examId=${encodeURIComponent(selectedExamId)}`, {
        method: "DELETE",
        headers: userId ? { "x-kanatara-user-id": String(userId) } : undefined,
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to reset exam session");
      }

      const data = await response.json();
      const clearedSession = (data.session ?? createDefaultSession(selectedExamId)) as StoredExamSession;
      loadedExamIdRef.current = selectedExamId;
      lastSavedSessionRef.current = JSON.stringify(clearedSession);
      setSessionStatus("idle");
      setSession(createStartedSession(selectedExamId));
      
      // 通知外部组件已重置
      onReset?.();
    } catch (error) {
      console.error("Failed to reset exam session:", error);
      loadedExamIdRef.current = selectedExamId;
      lastSavedSessionRef.current = JSON.stringify(createDefaultSession(selectedExamId));
      setSessionStatus("error");
      setSession(createStartedSession(selectedExamId));
    } finally {
      setIsResetting(false);
    }
  };

  const getPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!penEnabled || !session.started) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const point = getPoint(event);
    canvas.setPointerCapture(event.pointerId);
    strokesRef.current.push({ points: [point] });
    setIsDrawing(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!penEnabled || !isDrawing || !session.started) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    if (!stroke) return;
    const point = getPoint(event);
    const lastPoint = stroke.points[stroke.points.length - 1];
    stroke.points.push(point);
    if (!lastPoint) return;
    context.strokeStyle = "#e11d48";
    context.lineWidth = 2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(lastPoint.x, lastPoint.y);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!penEnabled || !session.started) return;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.releasePointerCapture(event.pointerId);
    }
    setIsDrawing(false);
    setStrokeCount(strokesRef.current.length);
  };

  const handleSaveAnnotatedPdf = async () => {
    if (!session.started || !currentExam?.pdfUrl || !canvasRef.current) return;
    setSavingPdf(true);
    setSaveMessage(null);
    try {
      const pdfBytes = await fetch(currentExam.pdfUrl).then((response) => response.arrayBuffer());
      const { PDFDocument } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pngDataUrl = canvasRef.current.toDataURL("image/png");
      const pngImage = await pdfDoc.embedPng(pngDataUrl);
      const firstPage = pdfDoc.getPage(0);
      const { width, height } = firstPage.getSize();
      const canvasWidth = canvasRef.current.width || 1;
      const canvasHeight = canvasRef.current.height || 1;
      const scale = Math.min(width / canvasWidth, height / canvasHeight);
      const pngWidth = canvasWidth * scale;
      const pngHeight = canvasHeight * scale;
      firstPage.drawImage(pngImage, {
        x: 0,
        y: height - pngHeight,
        width: pngWidth,
        height: pngHeight,
        opacity: 0.8,
      });
      const updated = await pdfDoc.save();
      // 将 Uint8Array 转换为 ArrayBuffer 以解决类型兼容性问题
      const arrayBuffer = updated.buffer.slice(updated.byteOffset, updated.byteOffset + updated.byteLength) as ArrayBuffer;
      const blob = new Blob([arrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${currentExam.id}-annotated.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      setSaveMessage("已导出带批注的 PDF");
    } catch (error) {
      console.error("Failed to save annotated PDF:", error);
      setSaveMessage("导出失败，请重试");
    } finally {
      setSavingPdf(false);
    }
  };

  const renderPreStart = () => (
    <div className="space-y-4 rounded-2xl border border-warm-peach/20 bg-white p-6">
      <p className="text-sm text-warm-text-sub/80">试卷和你上次的作答记录会自动绑定到当前账号。点击“开始考试”后会自动载入听力音频。</p>
      {metaText ? <span className="text-xs text-warm-text-sub/70">当前试卷：{metaText}</span> : null}
      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-warm-peach/10">
        <label className="flex items-center gap-2 text-sm text-warm-text cursor-pointer">
          <input 
            type="checkbox" 
            checked={session.skipListening} 
            onChange={(e) => updateSession({ skipListening: e.target.checked })} 
            className="w-4 h-4 rounded border-warm-peach/40 text-[#E2A946] focus:ring-[#E2A946]"
          />
          <span>跳过听力（不做听力题，不显示音频播放器）</span>
        </label>
      </div>
    </div>
  );

  const renderStarted = () => (
    <>
      <div className={`space-y-2 mb-4 ${session.skipListening ? "hidden" : "block"}`}>
        <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-warm-peach/20">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-warm-text">听力播放</span>
            <span className="text-xs text-warm-text-sub/70">当前: {currentExam?.audioFiles[session.currentTrackIndex]?.name ?? "无"}</span>
          </div>
          <select 
            className="text-xs border border-warm-peach/30 rounded px-2 py-1 bg-white outline-none focus:border-[#E2A946]"
            onChange={(e) => {
              if (audioRef.current) audioRef.current.playbackRate = parseFloat(e.target.value);
            }}
            defaultValue="1"
            disabled={!!session.score}
          >
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1">1.0x (正常)</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2.0x</option>
          </select>
        </div>
        <audio
          ref={audioRef}
          controls
          className="w-full h-12 outline-none rounded bg-[#FFF9F5]"
        onEnded={() => {
          const lastIndex = Math.max((currentExam?.audioFiles.length ?? 1) - 1, 0);
          if (session.currentTrackIndex < lastIndex) {
            updateSession({ currentTrackIndex: session.currentTrackIndex + 1 });
          }
        }}
        preload="none"
      />
      </div>
      <div className={`grid gap-6 ${embedded ? "" : "lg:grid-cols-[1.6fr,1fr]"}`}>
        <div className="space-y-3 rounded-2xl border border-warm-peach/20 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-warm-text-sub/70">试卷 PDF · 支持手写批注</p>
              <p className="font-semibold text-warm-text">{currentExam?.title ?? "未选择试卷"}</p>
              {metaText ? <p className="mt-1 text-xs text-warm-text-sub/70">{metaText}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="rounded-md border border-warm-peach/30 px-3 py-2 text-sm" onClick={() => setPenEnabled((value) => !value)} disabled={!currentExam?.pdfUrl}>
                {penEnabled ? "关闭笔迹" : "开启笔迹"}
              </button>
              <button className="rounded-md border border-warm-peach/30 px-3 py-2 text-sm disabled:opacity-50" onClick={clearAnnotations} disabled={!strokeCount}>
                清空笔迹
              </button>
              <button className="rounded-md bg-[#E2A946] px-3 py-2 text-sm text-white disabled:opacity-50" onClick={handleSaveAnnotatedPdf} disabled={!currentExam?.pdfUrl || savingPdf}>
                {savingPdf ? "导出中..." : "导出批注 PDF"}
              </button>
            </div>
          </div>

          <div ref={viewerRef} className="relative overflow-hidden rounded-xl border border-warm-peach/20 bg-white" style={{ minHeight: embedded ? 520 : "calc(100vh - 220px)", height: embedded ? 520 : "calc(100vh - 220px)" }}>
            {currentExam?.pdfUrl ? (
              <iframe
                src={`${currentExam.pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                className="absolute inset-0 h-full w-full border-0"
                title="exam-pdf"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-warm-text-sub/70">当前试卷缺少 PDF 文件</div>
            )}
            <canvas
              ref={canvasRef}
              className="absolute inset-0"
              style={{ pointerEvents: penEnabled ? "auto" : "none", touchAction: penEnabled ? "none" : "auto" }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => setIsDrawing(false)}
            />
          </div>
          {saveMessage ? <p className="text-xs text-warm-text-sub/80">{saveMessage}</p> : null}
        </div>

        <div className="space-y-4 rounded-2xl border border-warm-peach/20 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-warm-text-sub/70">作答区 · 自动保存</p>
              <p className="font-semibold text-warm-text">共 {totalQuestions} 题 · 已答 {answeredCount}</p>
            </div>
            {session.score ? (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700">
                得分 {session.score.correct}/{session.score.total} · 用时 {formatTime(session.elapsedSeconds || elapsed)}
              </span>
            ) : (
              session.started ? <span className="rounded-full bg-warm-peach/20 px-3 py-1 text-sm text-warm-text/80 font-mono">用时 {formatTime(elapsed)}</span> : null
            )}
          </div>

          {currentQuestion ? (
            <>
              <div className="space-y-3 rounded-xl border border-warm-peach/20 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-warm-text">
                    第 {currentQuestion.questionNumber} 题
                    {currentQuestion.section ? ` · ${currentQuestion.section}` : ""}
                  </p>
                  <span className="text-xs text-warm-text-sub/70">{session.currentQuestionIndex + 1}/{totalQuestions}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((choice) => (
                    <label
                      key={choice}
                      className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                        session.userAnswers[currentQuestion.answerKeyId] === choice ? "border-slate-900 bg-[#FFF9F5]" : "border-warm-peach/20"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${currentQuestion.answerKeyId}`}
                        checked={session.userAnswers[currentQuestion.answerKeyId] === choice}
                        disabled={!!session.score}
                        onChange={() =>
                          updateSession({
                            userAnswers: {
                              ...session.userAnswers,
                              [currentQuestion.answerKeyId]: choice,
                            },
                          })
                        }
                      />
                      <span>选项 {choice}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((question, index) => {
                  const answered = session.userAnswers[question.answerKeyId] !== null && session.userAnswers[question.answerKeyId] !== undefined;
                  return (
                    <button
                      key={question.answerKeyId}
                      onClick={() => updateSession({ currentQuestionIndex: index })}
                      className={`rounded-md border px-2 py-2 text-sm ${
                        index === session.currentQuestionIndex
                          ? "border-slate-900 bg-[#E2A946] text-white"
                          : answered
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : "border-warm-peach/20 bg-white text-warm-text-sub"
                      }`}
                    >
                      {question.questionNumber}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2">
                <button className="rounded-md border border-warm-peach/30 px-3 py-2 text-sm disabled:opacity-50" onClick={() => updateSession({ currentQuestionIndex: Math.max(0, session.currentQuestionIndex - 1) })} disabled={session.currentQuestionIndex === 0}>
                  上一题
                </button>
                <button className="rounded-md border border-warm-peach/30 px-3 py-2 text-sm disabled:opacity-50" onClick={() => updateSession({ currentQuestionIndex: Math.min(totalQuestions - 1, session.currentQuestionIndex + 1) })} disabled={session.currentQuestionIndex >= totalQuestions - 1}>
                  下一题
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-warm-text-sub/70">未检测到可判分的选择题，请检查试卷答案 JSON。</p>
          )}

          {session.score ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FFF9F5] border border-warm-peach/30 p-4 shrink-0">
                <h4 className="text-sm font-semibold text-warm-text mb-3">汇总统计</h4>
                <div className="grid grid-cols-3 gap-2 text-center divide-x divide-warm-peach/20">
                  <div>
                    <p className="text-2xl font-bold text-emerald-600">{session.score.correct}</p>
                    <p className="text-xs text-warm-text-sub">正确</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-rose-500">{session.score.total - session.score.correct}</p>
                    <p className="text-xs text-warm-text-sub">错误</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#E2A946]">
                      {Math.round((session.score.correct / session.score.total) * 100)}%
                    </p>
                    <p className="text-xs text-warm-text-sub">正确率</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold text-warm-text">结果回顾</p>
                <div className="grid gap-2 sm:grid-cols-2">
                {results.map((item) => (
                  <div key={item.answerKeyId} className={`rounded-md border p-2 text-sm ${item.correct ? "border-emerald-300 bg-emerald-50" : "border-rose-300 bg-rose-50"}`}>
                    <div className="flex items-center justify-between">
                      <span>
                        题 {item.questionNumber}
                        {item.section ? ` · ${item.section}` : ""}
                      </span>
                      <span className="text-xs">{item.correct ? "正确" : "错误"}</span>
                    </div>
                    <p className="text-xs text-warm-text-sub/80">你的答案：{item.userAnswer ?? "-"} / 正确答案：{item.answer}</p>
                  </div>
                ))}
              </div>
              
              {session.history && session.history.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-warm-peach/20">
                  <p className="text-sm font-semibold text-warm-text">历史成绩 ({session.history.length}次)</p>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {[...session.history].reverse().map((entry, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs bg-white border border-warm-peach/20 rounded p-2">
                        <span className="text-warm-text-sub">{new Date(entry.submittedAt).toLocaleString()}</span>
                        <span className="font-medium">
                          得分: {entry.score.correct}/{entry.score.total} · 用时: {formatTime(entry.elapsedSeconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );

  if (!exams.length) {
    return (
      <section className="space-y-4">
        {!embedded ? <h1 className="text-2xl font-bold text-warm-text">真题练习</h1> : null}
        <p className="text-warm-text-sub/80">`exams` 文件夹下未找到任何试卷。</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {!embedded ? (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-warm-text">真题练习</h1>
            <p className="text-sm text-warm-text-sub/80">选择试卷后开始考试，听力、作答记录和阅卷结果都会自动按账号保存。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!hideExamPicker ? (
              <select value={selectedExamId} onChange={(event) => setSelectedExamId(event.target.value)} className="rounded-md border border-warm-peach/30 px-3 py-2 text-sm">
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.title}
                  </option>
                ))}
              </select>
            ) : null}
            {canRestartExam ? (
              <button
                className="rounded-md border border-warm-peach/30 px-4 py-2 text-sm text-warm-text disabled:opacity-50"
                onClick={handleRestartExam}
                disabled={isResetting || sessionStatus === "loading"}
              >
                {isResetting ? "重新开始中..." : "重新开始当前试卷"}
              </button>
            ) : null}
            <button className="rounded-md bg-[#E2A946] px-4 py-2 text-white disabled:opacity-50" onClick={handlePrimaryAction} disabled={!currentExam || !currentExam.pdfUrl || (session.started && !totalQuestions)}>
              {session.started ? "交卷阅分" : "开始考试"}
            </button>
            {sessionStatus !== "idle" ? <span className="text-xs text-warm-text-sub/70">{sessionStatus === "loading" ? "正在恢复记录..." : sessionStatus === "saving" ? "正在保存..." : sessionStatus === "saved" ? "已保存" : "保存异常"}</span> : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-warm-peach/20 bg-[#FFF9F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-warm-text">真题练习嵌入区</h4>
              <p className="text-sm text-warm-text-sub/80">留在梯度页内完成整套试卷，进度会自动记到当前账号。</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!hideExamPicker ? (
                <select value={selectedExamId} onChange={(event) => setSelectedExamId(event.target.value)} className="rounded-md border border-warm-peach/30 bg-white px-3 py-2 text-sm">
                  {exams.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                      {exam.title}
                    </option>
                  ))}
                </select>
              ) : null}
              <button className="rounded-md bg-[#E2A946] px-4 py-2 text-sm text-white disabled:opacity-50" onClick={handlePrimaryAction} disabled={!currentExam || !currentExam.pdfUrl || (session.started && !totalQuestions)}>
                {session.started ? "交卷阅分" : "开始考试"}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-warm-text-sub/70">
            <span>保存状态：{sessionStatus === "loading" ? "恢复中" : sessionStatus === "saving" ? "保存中" : sessionStatus === "saved" ? "已保存" : sessionStatus === "error" ? "异常" : "空闲"}</span>
            <span>已答 {answeredCount}/{totalQuestions}</span>
            {session.score ? <span>得分 {session.score.correct}/{session.score.total}</span> : null}
          </div>
        </div>
      )}

      {!session.started ? renderPreStart() : renderStarted()}
    </section>
  );
};
