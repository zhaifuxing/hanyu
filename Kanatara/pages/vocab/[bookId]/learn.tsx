import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { getVocabBook, getVocabEntries, type VocabBook, type VocabEntry } from "../../../lib/vocabBooks";
import prisma from "../../../lib/prisma";
import redis from "../../../lib/redis";
import { getUserIdFromSession } from "../../../lib/auth";

type Props = {
  book: VocabBook;
  entries: VocabEntry[];
  total: number;
  page: number;
  pageSize: number;
  files: string[];
  units: string[];
  selectedFile: string | null;
  selectedUnit: string | null;
  currentUserId: number;
  initialStatus: Record<string, string>;
};

const VIEW_PROGRESS_KEY = "kanatara_vocab_view";
const STATUS_STORAGE_KEY = "kanatara_vocab_status";

function loadBookStatus(userId: number, bookId: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    if (!raw) return {};
    const allStatus = JSON.parse(raw) as Record<string, Record<string, Record<string, string>>>;
    return allStatus[String(userId)]?.[bookId] ?? {};
  } catch (error) {
    console.warn("Failed to load vocab status from localStorage:", error);
    return {};
  }
}

function saveBookStatus(userId: number, bookId: string, statusMap: Record<string, string>) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    const allStatus = raw ? (JSON.parse(raw) as Record<string, Record<string, Record<string, string>>>) : {};
    if (!allStatus[String(userId)]) {
      allStatus[String(userId)] = {};
    }
    allStatus[String(userId)][bookId] = statusMap;
    localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(allStatus));
  } catch (error) {
    console.warn("Failed to save vocab status to localStorage:", error);
  }
}

function loadViewProgress(userId: number) {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(VIEW_PROGRESS_KEY);
    if (!raw) return {};
    const allProgress = JSON.parse(raw) as Record<string, Record<string, unknown>>;
    return allProgress[String(userId)] ?? {};
  } catch (error) {
    console.warn("Failed to load vocab view progress from localStorage:", error);
    return {};
  }
}

function saveViewProgress(userId: number, bookId: string, value: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(VIEW_PROGRESS_KEY);
    const allProgress = raw ? (JSON.parse(raw) as Record<string, Record<string, unknown>>) : {};
    const currentUserProgress = (allProgress[String(userId)] as Record<string, unknown>) ?? {};
    currentUserProgress[bookId] = value;
    allProgress[String(userId)] = currentUserProgress;
    localStorage.setItem(VIEW_PROGRESS_KEY, JSON.stringify(allProgress));
  } catch (error) {
    console.warn("Failed to save vocab view progress to localStorage:", error);
  }
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const bookId = context.params?.bookId as string;
  const page = Math.max(1, parseInt(String(context.query.page ?? "1"), 10) || 1);
  const pageSize = Math.max(1, Math.min(100, parseInt(String(context.query.pageSize ?? "20"), 10) || 20));
  const selectedFile = typeof context.query.file === "string" ? context.query.file : null;
  const selectedUnit = typeof context.query.unit === "string" ? context.query.unit : null;

  const book = getVocabBook(bookId);
  if (!book) return { notFound: true };

  const entriesAll = getVocabEntries(bookId).filter((entry) => {
    if (selectedFile && entry.sourceFile !== selectedFile) return false;
    if (selectedUnit && entry.unit !== selectedUnit) return false;
    return true;
  });

  const start = (page - 1) * pageSize;
  const entries = entriesAll.slice(start, start + pageSize);

  const userId = await getUserIdFromSession(context.req);
  if (!userId) {
    return {
      redirect: { destination: "/login", permanent: false },
    };
  }

  const initialStatus: Record<string, string> = {};

  if (prisma) {
    try {
      const rows = await prisma.wordProgress.findMany({
        where: { userId, bookId },
        select: { wordId: true, status: true },
      });
      rows.forEach((row) => {
        initialStatus[`${bookId}-${row.wordId}`] = row.status;
      });
    } catch (error) {
      console.warn("Failed to load vocab status from database:", error);
    }
  }

  try {
    const redisKey = `user_progress:${userId}`;
    const redisData = await redis.hgetall(redisKey);
    Object.entries(redisData).forEach(([field, status]) => {
      if (!field.startsWith(`${bookId}:`)) return;
      const wordId = field.split(":")[1];
      initialStatus[`${bookId}-${wordId}`] = status;
    });
  } catch (error) {
    console.warn("Failed to load vocab status from Redis:", error);
  }

  return {
    props: {
      book,
      entries,
      total: entriesAll.length,
      page,
      pageSize,
      files: book.files ?? [],
      units: book.units ?? [],
      selectedFile,
      selectedUnit,
      currentUserId: userId,
      initialStatus,
    },
  };
};

const LearnPage = ({
  book,
  entries,
  total,
  page,
  pageSize,
  files,
  units,
  selectedFile,
  selectedUnit,
  currentUserId,
  initialStatus,
}: InferGetServerSidePropsType<typeof getServerSideProps>) => {
  const router = useRouter();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const [jumpPage, setJumpPage] = useState(String(page));
  const [statusFilter, setStatusFilter] = useState<"all" | "known" | "fuzzy" | "unknown">("all");
  const [statusMap, setStatusMap] = useState<Record<string, string>>(initialStatus);
  const [revealedMobile, setRevealedMobile] = useState<Record<string, boolean>>({});
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setJumpPage(String(page));
  }, [page]);

  useEffect(() => {
    const persistedStatus = loadBookStatus(currentUserId, book.id);
    setStatusMap({ ...initialStatus, ...persistedStatus });
  }, [book.id, currentUserId, initialStatus]);

  useEffect(() => {
    const currentBookStatus = Object.fromEntries(
      Object.entries(statusMap).filter(([key]) => key.startsWith(`${book.id}-`))
    );
    saveBookStatus(currentUserId, book.id, currentBookStatus);
  }, [book.id, currentUserId, statusMap]);

  const buildLink = (patch: Partial<{ page: number; pageSize: number; file: string | null; unit: string | null }>) => {
    const params = new URLSearchParams();
    params.set("page", String(patch.page ?? page));
    params.set("pageSize", String(patch.pageSize ?? pageSize));
    const nextFile = patch.file === undefined ? selectedFile : patch.file;
    const nextUnit = patch.unit === undefined ? selectedUnit : patch.unit;
    if (nextFile) params.set("file", nextFile);
    if (nextUnit) params.set("unit", nextUnit);
    return `/vocab/${encodeURIComponent(book.id)}/learn?${params.toString()}`;
  };

  useEffect(() => {
    saveViewProgress(currentUserId, book.id, {
      page,
      pageSize,
      file: selectedFile,
      unit: selectedUnit,
      updatedAt: Date.now(),
    });
  }, [book.id, currentUserId, page, pageSize, selectedFile, selectedUnit]);

  useEffect(() => {
    if (!router.isReady) return;
    const hasExplicitQuery =
      typeof router.query.page === "string" ||
      typeof router.query.pageSize === "string" ||
      typeof router.query.file === "string" ||
      typeof router.query.unit === "string";
    if (hasExplicitQuery) return;
    const allProgress = loadViewProgress(currentUserId);
    const saved = allProgress[book.id] as
      | { page?: number; pageSize?: number; file?: string | null; unit?: string | null }
      | undefined;
    if (!saved) return;
    if (saved.page === page && saved.pageSize === pageSize && (saved.file || null) === selectedFile && (saved.unit || null) === selectedUnit) return;
    router.replace(buildLink({ page: saved.page, pageSize: saved.pageSize, file: saved.file ?? null, unit: saved.unit ?? null }));
  }, [book.id, currentUserId, page, pageSize, router.isReady, selectedFile, selectedUnit]);

  const updateStatus = async (wordId: string, status: "known" | "fuzzy" | "unknown") => {
    const key = `${book.id}-${wordId}`;
    if (updatingIds.has(wordId)) return;
    setStatusMap((prev) => ({ ...prev, [key]: status }));
    setUpdatingIds((prev) => new Set(prev).add(wordId));
    try {
      const response = await fetch("/api/vocab/updateStatus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId: book.id, wordId, status }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        console.warn("Failed to persist vocab status:", payload?.message ?? response.statusText);
      } else if (payload?.warning) {
        console.warn("Vocab status backend warning:", payload.warning);
      }
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(wordId);
        return next;
      });
    }
  };

  const filtered = useMemo(() => {
    if (statusFilter === "all") return entries;
    return entries.filter((entry) => statusMap[`${entry.bookId}-${entry.id}`] === statusFilter);
  }, [entries, statusFilter, statusMap]);

  const goToPage = () => {
    const target = parseInt(jumpPage, 10);
    if (Number.isNaN(target) || target < 1 || target > totalPages) {
      alert(`请输入 1 到 ${totalPages} 的页码`);
      return;
    }
    router.push(buildLink({ page: target }));
  };

  return (
    <>
      <Head>
        <title>{book.title} · 单词记忆</title>
      </Head>
      <div className="min-h-screen bg-white text-gray-900">
        <div className="w-full border-b border-gray-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold">单词记忆</h1>
              <p className="text-xs text-gray-500 mt-1">{book.title}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Link href="/vocab" className="px-3 py-2 rounded-md border border-gray-300 hover:bg-gray-50">
                词书列表
              </Link>
              <Link href={`/vocab/${encodeURIComponent(book.id)}/review`} className="px-4 py-2 rounded-md bg-gray-900 text-white hover:bg-gray-800">
                进入复习
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-6 space-y-5">
          <div className="grid md:grid-cols-3 gap-3">
            <label className="text-sm">
              <span className="text-gray-600">按分册浏览</span>
              <select
                value={selectedFile ?? ""}
                onChange={(e) => router.push(buildLink({ page: 1, file: e.target.value || null }))}
                className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">全部分册</option>
                {files.map((file) => (
                  <option key={file} value={file}>
                    {file.replace(".json", "")}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-gray-600">按 Unit 浏览（两层分级）</span>
              <select
                value={selectedUnit ?? ""}
                onChange={(e) => router.push(buildLink({ page: 1, unit: e.target.value || null }))}
                className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">全书浏览</option>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-gray-600">每页数量</span>
              <select
                value={String(pageSize)}
                onChange={(e) => router.push(buildLink({ page: 1, pageSize: parseInt(e.target.value, 10) }))}
                className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
              >
                {[20, 30, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2 text-sm flex-wrap">
            <span className="text-gray-600">状态筛选:</span>
            {[
              { key: "all", label: "全部" },
              { key: "known", label: "认识" },
              { key: "fuzzy", label: "模糊" },
              { key: "unknown", label: "不认识" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key as any)}
                className={`px-3 py-2 rounded-full border ${
                  statusFilter === item.key ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((entry) => {
              const key = `${entry.bookId}-${entry.id}`;
              const status = statusMap[key];
              const mobileOpen = !!revealedMobile[key];
              return (
                <div key={key} className="group relative rounded-2xl p-4 pb-14 shadow-sm hover:shadow-md transition border bg-white border-gray-200">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xl font-semibold text-gray-900">{entry.term}</p>
                        {entry.pos && <span className="text-xs text-gray-500">{entry.pos}</span>}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{entry.unit ?? "默认单元"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevealedMobile((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className="h-9 w-9 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50"
                      aria-label="点击显示释义"
                    >
                      释
                    </button>
                  </div>

                  <div className="mt-3 space-y-2 text-sm">
                    {entry.example && <div className="text-gray-700">{entry.example}</div>}
                    <div className="rounded-lg px-2 py-2 bg-gray-50">
                      <span className="text-gray-500 mr-1">中文:</span>
                      <span className={`hidden group-hover:inline ${mobileOpen ? "!inline" : ""}`}>{entry.definition}</span>
                      <span className={`text-gray-400 ${mobileOpen ? "hidden" : "group-hover:hidden"}`}>鼠标悬停 / 轻触显示</span>
                    </div>
                  </div>

                  <div className="absolute inset-x-4 bottom-3 flex items-center gap-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition">
                    <button
                      type="button"
                      onClick={() => updateStatus(entry.id, "known")}
                      disabled={updatingIds.has(entry.id)}
                      className="text-xs px-3 py-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
                    >
                      认识
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(entry.id, "fuzzy")}
                      disabled={updatingIds.has(entry.id)}
                      className="text-xs px-3 py-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-700"
                    >
                      模糊
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(entry.id, "unknown")}
                      disabled={updatingIds.has(entry.id)}
                      className="text-xs px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700"
                    >
                      不认识
                    </button>
                    {status && <span className="ml-auto text-[11px] text-gray-500">已标记: {status}</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-700 py-4">
            <div>
              第 {page} / {totalPages} 页 · 共 {total} 词
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={buildLink({ page: Math.max(1, page - 1) })}
                className={`px-3 py-2 rounded-md border border-gray-300 hover:bg-gray-50 ${page === 1 ? "opacity-50 pointer-events-none" : ""}`}
              >
                上一页
              </Link>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && goToPage()}
                className="w-20 px-2 py-2 border border-gray-300 rounded-md text-center"
              />
              <button onClick={goToPage} className="px-3 py-2 rounded-md bg-[#E2A946] text-white hover:bg-[#D49B38]">
                跳转
              </button>
              <Link
                href={buildLink({ page: Math.min(totalPages, page + 1) })}
                className={`px-3 py-2 rounded-md border border-gray-300 hover:bg-gray-50 ${page >= totalPages ? "opacity-50 pointer-events-none" : ""}`}
              >
                下一页
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LearnPage;
