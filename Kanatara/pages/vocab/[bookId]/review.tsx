import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import Head from "next/head";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getVocabBook, getVocabEntries, type VocabBook, type VocabEntry } from "../../../lib/vocabBooks";

type Props = {
  book: VocabBook;
  entries: VocabEntry[];
};

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const bookId = context.params?.bookId as string;
  const book = getVocabBook(bookId);
  if (!book) return { notFound: true };
  const entries = getVocabEntries(bookId).slice(0, 200);
  return { props: { book, entries } };
};

const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

const ReviewPage = ({ book, entries }: InferGetServerSidePropsType<typeof getServerSideProps>) => {
  const [queue, setQueue] = useState(() => shuffle(entries));
  const [known, setKnown] = useState(0);
  const [unknown, setUnknown] = useState(0);
  const [mobileReveal, setMobileReveal] = useState(false);

  const current = useMemo(() => queue[0], [queue]) as VocabEntry | undefined;

  const next = () => {
    setQueue((prev) => prev.slice(1));
    setMobileReveal(false);
  };

  if (!current) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">本轮复习完成</h1>
          <p className="text-gray-600 mt-2">
            认识 {known} · 不认识 {unknown}
          </p>
          <Link href={`/vocab/${encodeURIComponent(book.id)}/learn`} className="inline-block mt-5 px-4 py-2 rounded-md bg-gray-900 text-white">
            返回学习页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{book.title} · 单词复习</title>
      </Head>
      <div className="min-h-screen bg-white text-gray-900 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="flex items-center justify-between mb-4 text-sm text-gray-700">
            <div className="font-semibold">{book.title}</div>
            <div>
              认识 {known} · 不认识 {unknown} · 剩余 {queue.length}
            </div>
          </div>

          <div className="group rounded-3xl p-6 shadow-md border border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <p className="text-4xl font-semibold text-gray-900">{current.term}</p>
              <button
                onClick={() => setMobileReveal((v) => !v)}
                className="px-3 py-1.5 rounded-full border border-gray-300 text-sm hover:bg-gray-50"
              >
                轻触释义
              </button>
            </div>

            {current.example && <p className="text-sm text-gray-600 mt-4">{current.example}</p>}

            <div className="mt-6 rounded-xl bg-gray-50 px-4 py-5 min-h-[88px]">
              <p className={`text-lg text-gray-800 hidden group-hover:block ${mobileReveal ? "!block" : ""}`}>{current.definition}</p>
              <p className={`text-gray-400 ${mobileReveal ? "hidden" : "group-hover:hidden"}`}>中文释义默认隐藏，鼠标悬停或轻触显示</p>
            </div>

            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => {
                  setUnknown((n) => n + 1);
                  next();
                }}
                className="px-4 py-2 rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              >
                不认识
              </button>
              <button
                onClick={() => {
                  setKnown((n) => n + 1);
                  next();
                }}
                className="px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              >
                认识
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ReviewPage;

