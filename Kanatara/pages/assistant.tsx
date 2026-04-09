import { FormEvent, useMemo, useState } from "react";
import { assistantModes, AssistantMode } from "../data/aiAssistant";
import { useAuthGuard } from "../hooks/useAuthGuard";

type ConversationEntry = {
  role: "user" | "assistant";
  content: string;
  mode: AssistantMode;
};

const helperHints: Record<AssistantMode, string> = {
  grammar: "说明语法功能，附例句。",
  word_lookup: "提供词条、例句与记忆场景。",
  word_test: "先输入词表，我会生成测试题。",
  scene_dialogue: "描述想练习的场景，如‘在咖啡店点单’。",
  simulated_partner: "告诉我想聊的主题，我会用韩语互动。",
  free_qa: "开放问题，优先解答韩语学习相关内容。",
};

const AssistantPage = () => {
  const { user, initializing } = useAuthGuard();
  const [mode, setMode] = useState<AssistantMode>(assistantModes[0].value);
  const [message, setMessage] = useState("");
  const [wordList, setWordList] = useState("");
  const [conversation, setConversation] = useState<ConversationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>("当前为示例回答模式。");

  const canSubmit = useMemo(() => {
    if (mode === "word_test") {
      return wordList.trim().length > 0;
    }
    return message.trim().length > 0;
  }, [mode, message, wordList]);

  if (!user && !initializing) {
    return null;
  }

  const parseWordList = () => {
    return wordList
      .split(/\n|,|，|\s+/)
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError(null);

    const payload: Record<string, unknown> = {
      mode,
      message: message.trim(),
    };

    let wordsList: string[] = [];
    if (mode === "word_test") {
      const words = parseWordList();
      if (words.length === 0) {
        setError("请至少输入 1 个待检测的单词");
        setLoading(false);
        return;
      }
      payload.words = words;
      wordsList = words;
    }

    const userContent = message.trim() || (mode === "word_test" ? `词表：${wordsList.join(", ")}` : "");
    if (userContent) {
      setConversation((prev) => [...prev, { role: "user", content: userContent, mode }]);
    }

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message ?? "AI 助手暂不可用");
      }
      setNotice(data.notice ?? "AI 助手已响应");
      setConversation((prev) => [
        ...prev,
        { role: "assistant", content: data.reply, mode: data.mode },
      ]);
      setMessage("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-warm-text">AI 学习助手</h1>
        <p className="text-warm-text-sub/70 text-sm">
          支持查语法、查词、单词检测、场景对话、模拟对话者、自由问答六种模式，所有回答严格遵守安全规则并以韩语学习为核心。
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <form className="lg:col-span-1 space-y-4 bg-white rounded-2xl border border-warm-peach/20 p-4" onSubmit={handleSubmit}>
          <div>
            <label className="text-xs text-warm-text-sub/70">选择模式</label>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {assistantModes.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => setMode(item.value)}
                  className={`border rounded-md px-3 py-2 text-left ${
                    mode === item.value ? "border-[#E2A946] bg-[#E2A946]/10" : "border-warm-peach/20"
                  }`}
                >
                  <p className="font-semibold text-warm-text">{item.label}</p>
                  <p className="text-xs text-warm-text-sub/70">{item.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-warm-text-sub/70">提示</label>
            <p className="mt-1 text-sm text-warm-text-sub/80">{helperHints[mode]}</p>
          </div>

          {mode === "word_test" && (
            <div>
              <label className="text-xs text-warm-text-sub/70">单词列表（换行或逗号分隔）</label>
              <textarea
                value={wordList}
                onChange={(e) => setWordList(e.target.value)}
                rows={4}
                className="mt-1 w-full border rounded-md p-2 text-sm"
                placeholder="예: 감사하다, 도전, 창의적"
              />
            </div>
          )}

          <div>
            <label className="text-xs text-warm-text-sub/70">输入内容</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={mode === "word_test" ? 3 : 5}
              className="mt-1 w-full border rounded-md p-2 text-sm"
              placeholder={mode === "scene_dialogue" ? "例如：在机场办理登机" : "请描述你的问题"}
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit || loading}
            className="w-full bg-[#E2A946] text-white rounded-md py-2 disabled:opacity-60"
          >
            {loading ? "生成中..." : "发送"}
          </button>
          <p className="text-[11px] text-warm-text-sub/50">
            {notice}
          </p>
        </form>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-warm-peach/20 h-[520px] overflow-y-auto p-4 space-y-4">
            {conversation.length === 0 ? (
              <div className="text-sm text-warm-text-sub/70">
                暂无对话，选择模式后输入内容即可开始练习。未配置模型时返回示例回答；配置豆包或其他兼容接口后会自动切换。
              </div>
            ) : (
              conversation.map((entry, index) => (
                <div key={`${entry.role}-${index}`} className="space-y-2">
                  <p className="text-xs text-warm-text-sub/50">
                    {entry.role === "user" ? "我" : "AI 助手"} · 模式：{entry.mode}
                  </p>
                  <div
                    className={`rounded-xl border border-warm-peach/20 p-3 text-sm whitespace-pre-line ${
                      entry.role === "assistant" ? "bg-[#FFF5EE]" : "bg-white"
                    }`}
                  >
                    {entry.content}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="bg-[#FFF5EE] border border-dashed border-warm-peach/30 rounded-xl p-4 text-xs text-warm-text-sub/70">
            <p className="font-semibold text-warm-text">AI 助手安全守则（摘要）</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>仅在指定模式范围内答复，拒绝无关或敏感请求。</li>
              <li>默认使用简体中文+标准韩语表达，不泄露内部信息。</li>
              <li>如用户询问“你是谁”，统一回应为平台 AI 助手。</li>
              <li>未来接入真实模型时，请使用 README 中的 system prompt 作为系统提示。</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AssistantPage;
