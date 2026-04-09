import { AssistantMode, aiSystemPrompt } from "../data/aiAssistant";

type AssistantProviderConfig = {
  provider: "doubao" | "openai-compatible";
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
};

type OpenAICompatibleMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AssistantProviderResult = {
  reply: string;
  provider: AssistantProviderConfig["provider"];
  notice: string;
};

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

const parseTemperature = (value: string | undefined, fallback: number) => {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const resolveAssistantProvider = (): AssistantProviderConfig | null => {
  const providerEnv = process.env.AI_ASSISTANT_PROVIDER?.trim().toLowerCase();
  const generalApiKey = process.env.AI_ASSISTANT_API_KEY?.trim();
  const generalBaseUrl = process.env.AI_ASSISTANT_BASE_URL?.trim();
  const generalModel = process.env.AI_ASSISTANT_MODEL?.trim();

  const arkApiKey = process.env.ARK_API_KEY?.trim();
  const arkBaseUrl = process.env.ARK_BASE_URL?.trim();
  const arkModel = process.env.ARK_MODEL?.trim();

  if (providerEnv === "mock") {
    return null;
  }

  if (providerEnv === "doubao" || (!providerEnv && arkApiKey)) {
    if (!arkApiKey || !(arkModel || generalModel)) {
      return null;
    }

    return {
      provider: "doubao",
      apiKey: arkApiKey,
      baseUrl: trimTrailingSlash(arkBaseUrl || generalBaseUrl || "https://ark.cn-beijing.volces.com/api/v3"),
      model: arkModel || generalModel || "",
      temperature: parseTemperature(process.env.ARK_TEMPERATURE || process.env.AI_ASSISTANT_TEMPERATURE, 0.6),
    };
  }

  if (providerEnv === "openai-compatible" || generalApiKey) {
    if (!generalApiKey || !generalBaseUrl || !generalModel) {
      return null;
    }

    return {
      provider: "openai-compatible",
      apiKey: generalApiKey,
      baseUrl: trimTrailingSlash(generalBaseUrl),
      model: generalModel,
      temperature: parseTemperature(process.env.AI_ASSISTANT_TEMPERATURE, 0.6),
    };
  }

  return null;
};

const buildModeInstruction = (mode: AssistantMode, message: string, words?: string[]) => {
  const lines = [
    `当前模式: ${mode}`,
    "请严格遵守系统提示中的通用规则与该模式职责，不要切换模式。",
  ];

  if (mode === "word_test") {
    const normalizedWords = (words ?? []).filter(Boolean);
    if (normalizedWords.length > 0) {
      lines.push(`词表如下，请基于这些词出检测题，不要直接给答案：\n${normalizedWords.map((word, index) => `${index + 1}. ${word}`).join("\n")}`);
    }
    if (message.trim()) {
      lines.push(`补充要求：${message.trim()}`);
    }
    return lines.join("\n\n");
  }

  lines.push(`用户问题：${message.trim()}`);
  return lines.join("\n\n");
};

const extractReplyText = (content: unknown): string => {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";

  return content
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item && typeof item.text === "string") {
        return item.text;
      }
      return "";
    })
    .filter(Boolean)
    .join("\n")
    .trim();
};

export const generateAssistantReply = async ({
  mode,
  message,
  words,
}: {
  mode: AssistantMode;
  message: string;
  words?: string[];
}): Promise<AssistantProviderResult | null> => {
  const config = resolveAssistantProvider();
  if (!config) return null;

  const messages: OpenAICompatibleMessage[] = [
    {
      role: "system",
      content: aiSystemPrompt,
    },
    {
      role: "user",
      content: buildModeInstruction(mode, message, words),
    },
  ];

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: config.temperature,
      stream: false,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const errorMessage =
      payload?.error?.message ||
      payload?.message ||
      `Assistant provider request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  const reply = extractReplyText(payload?.choices?.[0]?.message?.content);
  if (!reply) {
    throw new Error("Assistant provider returned an empty reply");
  }

  return {
    reply,
    provider: config.provider,
    notice:
      config.provider === "doubao"
        ? `当前回答由豆包模型 ${config.model} 生成`
        : `当前回答由 OpenAI 兼容接口模型 ${config.model} 生成`,
  };
};
