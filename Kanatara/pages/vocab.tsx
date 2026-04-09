import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getVocabBooks, type VocabBook } from "../lib/vocabBooks";
import { useAuthGuard } from "../hooks/useAuthGuard";

type Props = {
  books: VocabBook[];
};

type UploadedVocabResource = {
  id: number;
  title: string;
  description?: string;
  fileUrl: string;
  uploadDate: string;
  ownerRole: "teacher" | "creator";
};

export const getServerSideProps: GetServerSideProps<Props> = async () => {
  return { props: { books: getVocabBooks() } };
};

const VocabLanding = ({ books }: InferGetServerSidePropsType<typeof getServerSideProps>) => {
  const { user, initializing } = useAuthGuard();
  const [uploadedVocabResources, setUploadedVocabResources] = useState<UploadedVocabResource[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const res = await fetch("/api/content/resources?type=vocab");
      if (!res.ok) return;
      const data = await res.json();
      setUploadedVocabResources((data.resources || []).slice(0, 6));
    };
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [user]);

  if (!user && !initializing) return null;

  return (
    <div className="min-h-screen bg-[#FFF9F5] text-warm-text">
      <header className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
        <div>
          <p className="text-sm text-warm-text-sub/70">继续学习</p>
          <h1 className="text-3xl font-bold mt-1 text-warm-text">词汇学习</h1>
        </div>
        <div className="text-sm text-warm-text-sub/80">共 {books.length} 本词书</div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pb-10 space-y-10">
        <section>
          <h2 className="text-lg font-semibold mb-2 text-warm-text">系统词书</h2>
          <p className="text-sm text-warm-text-sub/70 mb-4">支持全书浏览与 Unit 分层浏览，学习页可记住上次位置。</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {books.map((book, idx) => (
              <Link
                key={book.id}
                href={`/vocab/${encodeURIComponent(book.id)}/learn`}
                className="group bg-gradient-to-br from-[#FFF9F5] to-[#FFF5EE] border border-warm-peach/20 rounded-2xl p-4 flex items-center gap-4 hover:-translate-y-1 hover:border-[#E2A946] transition"
              >
                <div className="h-14 w-14 rounded-xl bg-warm-peach/20 flex items-center justify-center text-2xl">
                  {String.fromCodePoint(0x1f4d6 + (idx % 4))}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-warm-text">{book.title}</p>
                  <p className="text-xs text-warm-text-sub/80 mt-1">
                    词条 {book.total} · Unit {book.units.length || 0}
                  </p>
                  <p className="text-[11px] text-[#E2A946] mt-1">进入记忆 / 复习</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2 text-warm-text">最新上传词书资料</h2>
          <p className="text-sm text-warm-text-sub/70 mb-4">教师与韩语博主上传后，这里会实时更新。</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {uploadedVocabResources.map((item) => (
              <a
                key={item.id}
                href={item.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-white border border-warm-peach/20 rounded-2xl p-4 hover:border-[#E2A946] transition"
              >
                <p className="font-semibold">{item.title}</p>
                {item.description && <p className="text-xs text-warm-text-sub/80 mt-1 line-clamp-2">{item.description}</p>}
                <p className="text-[11px] text-warm-text-sub/60 mt-2">
                  {item.uploadDate} · {item.ownerRole === "teacher" ? "教师上传" : "博主上传"}
                </p>
              </a>
            ))}
            {!uploadedVocabResources.length && (
              <div className="bg-white border border-dashed border-warm-peach/30 rounded-2xl p-4 text-sm text-warm-text-sub/70">
                暂无上传词书资料
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default VocabLanding;

