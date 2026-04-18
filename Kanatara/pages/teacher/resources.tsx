import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";

type ResourceType = "video" | "exam" | "document";

type ResourceItem = {
  id: number;
  title: string;
  type: ResourceType;
  description?: string;
  fileUrl: string;
  fileName: string;
  fileSize: string;
  uploadDate: string;
  isPublished: boolean;
  ownerRole?: "teacher" | "creator";
};

const TeacherResourcesPage = () => {
  const { user, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState<"all" | ResourceType>("all");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const isAuthorized = user?.role === "TEACHER";

  const loadResources = async () => {
    const res = await fetch("/api/teacher/resources");
    if (!res.ok) return;
    const data = await res.json();
    setResources(data.resources || []);
  };

  useEffect(() => {
    if (!user && !initializing) {
      setLoading(false);
      return;
    }
    if (!isAuthorized && !initializing) {
      setLoading(false);
      return;
    }

    let stopped = false;
    (async () => {
      try {
        await loadResources();
      } finally {
        if (!stopped) setLoading(false);
      }
    })();

    const timer = setInterval(loadResources, 10000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [user, initializing, isAuthorized]);

  const filteredResources = useMemo(() => {
    if (activeTab === "all") return resources;
    return resources.filter((item) => item.type === activeTab);
  }, [resources, activeTab]);

  if (loading || initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#E2A946]" />
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-warm-peach/20 p-10">
          <h1 className="text-2xl font-bold text-warm-text mb-3">无权访问</h1>
          <p className="text-warm-text-sub/70 mb-6">仅教师账号可访问该页面。</p>
          <Link href="/" className="inline-flex px-5 py-2 rounded-lg bg-[#E2A946] text-white">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F5]/40">
      <header className="bg-white border-b border-warm-peach/20 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/teacher" className="text-warm-text-sub/70 hover:text-[#E2A946]">
              返回
            </Link>
            <h1 className="text-xl font-bold text-warm-text">教学资源管理</h1>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2 rounded-lg bg-[#E2A946] text-white hover:bg-[#D49B38]"
          >
            上传资源
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex gap-2">
          {(["all", "video", "exam", "document"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg border ${
                activeTab === tab ? "bg-[#E2A946] text-white border-[#E2A946]" : "bg-white border-warm-peach/30"
              }`}
            >
              {tab === "all" ? "全部" : tab === "video" ? "视频" : tab === "exam" ? "考试" : "文档"}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-warm-peach/20 divide-y divide-warm-peach/10">
          {filteredResources.map((item) => (
            <div key={item.id} className="p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-warm-text truncate">{item.title}</div>
                <div className="text-xs text-warm-text-sub/70 mt-1">
                  {item.fileName} · {item.fileSize} · {item.uploadDate}
                  {item.ownerRole ? ` · ${item.ownerRole === "teacher" ? "教师上传" : "博主上传"}` : ""}
                </div>
                {item.description && <div className="text-sm text-warm-text-sub/80 mt-1">{item.description}</div>}
              </div>
              <a
                href={item.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 text-sm rounded-lg border border-warm-peach/30 hover:bg-[#FFF9F5]"
              >
                预览
              </a>
            </div>
          ))}
          {!filteredResources.length && <div className="p-8 text-center text-warm-text-sub/70">暂无资源</div>}
        </div>
      </main>

      {showUploadModal && (
        <UploadModal
          onClose={() => setShowUploadModal(false)}
          onUploaded={async () => {
            await loadResources();
            setShowUploadModal(false);
          }}
        />
      )}
    </div>
  );
};

const UploadModal = ({ onClose, onUploaded }: { onClose: () => void; onUploaded: () => Promise<void> }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fullVideoInputRef = useRef<HTMLInputElement>(null);
  const segmentVideoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<"video" | "exam" | "document" | "vocab">("video");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // 视频课程模式（保留现在 video 页面能力）
  const [asCourse, setAsCourse] = useState(true);
  const [courseDay, setCourseDay] = useState("");
  const [courseLevel, setCourseLevel] = useState("中级");
  const [courseOriginUrl, setCourseOriginUrl] = useState("");
  const [sentencesText, setSentencesText] = useState(
    JSON.stringify(
      [
        {
          korean: "한국어 문장",
          chinese: "中文翻译",
          words: ["단어1", "단어2"],
          note: "语法说明",
        },
      ],
      null,
      2
    )
  );
  const [fullVideoFile, setFullVideoFile] = useState<File | null>(null);
  const [segmentVideoFile, setSegmentVideoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      if (type === "video" && asCourse) {
        if (!courseDay) throw new Error("请填写课程 Day");
        if (!fullVideoFile || !segmentVideoFile) throw new Error("请上传完整视频和精听片段视频");
        const formData = new FormData();
        formData.append("day", courseDay);
        formData.append("title", title);
        formData.append("description", description);
        formData.append("level", courseLevel);
        formData.append("originUrl", courseOriginUrl);
        formData.append("sentences", sentencesText);
        formData.append("ownerRole", "teacher");
        formData.append("isPublished", String(isPublished));
        formData.append("fullVideo", fullVideoFile);
        formData.append("segmentVideo", segmentVideoFile);
        if (coverFile) formData.append("cover", coverFile);
        const res = await fetch("/api/video/upload", { method: "POST", body: formData });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err?.message || "课程上传失败");
        }
      } else {
        if (!file) throw new Error("请先选择文件");
        const formData = new FormData();
        formData.append("type", type);
        formData.append("title", title);
        formData.append("description", description);
        formData.append("isPublished", String(isPublished));
        formData.append("ownerRole", "teacher");
        formData.append("file", file);
        const res = await fetch("/api/teacher/upload", { method: "POST", body: formData });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err?.message || "上传失败");
        }
      }
      await onUploaded();
    } catch (error: any) {
      alert(error?.message || "上传失败");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-xl bg-white rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-warm-text">上传资源</h2>
          <button type="button" onClick={onClose} className="text-warm-text-sub/70">
            关闭
          </button>
        </div>
        <select
          className="w-full border border-warm-peach/30 rounded-lg px-3 py-2"
          value={type}
          onChange={(e) => setType(e.target.value as any)}
        >
          <option value="video">视频</option>
          <option value="exam">考试</option>
          <option value="document">文档</option>
          <option value="vocab">词书资料</option>
        </select>
        {type === "video" && (
          <label className="flex items-center gap-2 text-sm text-warm-text-sub/80">
            <input type="checkbox" checked={asCourse} onChange={(e) => setAsCourse(e.target.checked)} />
            作为系统课程上传（支持当前 video 页 Step1/Step2）
          </label>
        )}
        <input
          className="w-full border border-warm-peach/30 rounded-lg px-3 py-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="资源标题"
          required
        />
        <textarea
          className="w-full border border-warm-peach/30 rounded-lg px-3 py-2"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="资源描述（可选）"
          rows={3}
        />
        {type === "video" && asCourse ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                className="border border-warm-peach/30 rounded-lg px-3 py-2"
                value={courseDay}
                onChange={(e) => setCourseDay(e.target.value)}
                placeholder="Day（数字）"
                type="number"
                min={1}
              />
              <input
                className="border border-warm-peach/30 rounded-lg px-3 py-2"
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value)}
                placeholder="难度等级"
              />
            </div>
            <input
              className="w-full border border-warm-peach/30 rounded-lg px-3 py-2"
              value={courseOriginUrl}
              onChange={(e) => setCourseOriginUrl(e.target.value)}
              placeholder="原始链接（可选）"
            />
            <textarea
              className="w-full border border-warm-peach/30 rounded-lg px-3 py-2 font-mono text-xs"
              rows={6}
              value={sentencesText}
              onChange={(e) => setSentencesText(e.target.value)}
              placeholder="句子 JSON"
            />
            <div className="grid md:grid-cols-3 gap-2">
              <div className="border border-dashed border-warm-peach/30 rounded-lg p-3 text-center">
                <input ref={fullVideoInputRef} type="file" className="hidden" accept="video/*" onChange={(e) => setFullVideoFile(e.target.files?.[0] || null)} />
                <button type="button" className="px-3 py-1.5 rounded-lg border border-warm-peach/30 text-sm" onClick={() => fullVideoInputRef.current?.click()}>
                  完整视频
                </button>
                <div className="text-[11px] text-warm-text-sub/70 mt-1">{fullVideoFile ? fullVideoFile.name : "未选择"}</div>
              </div>
              <div className="border border-dashed border-warm-peach/30 rounded-lg p-3 text-center">
                <input ref={segmentVideoInputRef} type="file" className="hidden" accept="video/*" onChange={(e) => setSegmentVideoFile(e.target.files?.[0] || null)} />
                <button type="button" className="px-3 py-1.5 rounded-lg border border-warm-peach/30 text-sm" onClick={() => segmentVideoInputRef.current?.click()}>
                  精听片段
                </button>
                <div className="text-[11px] text-warm-text-sub/70 mt-1">{segmentVideoFile ? segmentVideoFile.name : "未选择"}</div>
              </div>
              <div className="border border-dashed border-warm-peach/30 rounded-lg p-3 text-center">
                <input ref={coverInputRef} type="file" className="hidden" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
                <button type="button" className="px-3 py-1.5 rounded-lg border border-warm-peach/30 text-sm" onClick={() => coverInputRef.current?.click()}>
                  封面图
                </button>
                <div className="text-[11px] text-warm-text-sub/70 mt-1">{coverFile ? coverFile.name : "可选"}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-warm-peach/30 rounded-lg p-4 text-center">
            <input ref={fileInputRef} type="file" className="hidden" accept={type === "video" ? "video/*" : undefined} onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <button type="button" className="px-4 py-2 rounded-lg border border-warm-peach/30" onClick={() => fileInputRef.current?.click()}>
              选择文件
            </button>
            <div className="text-xs text-warm-text-sub/70 mt-2">{file ? file.name : "未选择文件"}</div>
            {type === "video" && (
              <div className="text-[11px] text-warm-text-sub/60 mt-2">
                普通视频上传后会自动进入视频模块，并分配新的 Day。
              </div>
            )}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm text-warm-text-sub/80">
          <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
          上传后立即发布
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-warm-peach/30 rounded-lg">
            取消
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="flex-1 px-4 py-2 rounded-lg bg-[#E2A946] text-white disabled:opacity-60"
          >
            {uploading ? "上传中..." : "提交"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TeacherResourcesPage;
