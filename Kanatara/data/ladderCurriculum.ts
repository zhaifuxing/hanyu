export type HomeworkType = "recording" | "pdf" | "quiz";
export type UnitType = "video" | "exam" | "review" | "complete";
export type QuizQuestionType = "single" | "multiple" | "fill";

// 客户端考试单元类型，用于从 API 加载后构建
export interface ClientExamUnit {
  id: string;
  type: "exam";
  title: string;
  description: string;
  examLevel: "TOPIK I" | "TOPIK II";
  examMode: "full" | "choice-only";
  examId: string; // 对应 exams 文件夹的 ID
}

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  options?: string[];
  answer: string[];
}

export interface HomeworkDefinition {
  type: HomeworkType;
  title: string;
  description: string;
  accept?: string;
  quizQuestions?: QuizQuestion[];
}

export interface CourseUnitDefinition {
  id: string;
  type: UnitType;
  title: string;
  description: string;
  videoUrl?: string;
  minimumWatchRatio?: number;
  homework?: HomeworkDefinition;
  examLevel?: "TOPIK I" | "TOPIK II";
  examMode?: "full" | "choice-only";
}

export interface CoursePhaseDefinition {
  id: string;
  title: string;
  description: string;
  completionRule: "all" | "minimum-count";
  minimumCount?: number;
  units: CourseUnitDefinition[];
}

const PLACEHOLDER_VIDEOS = ["/VEDIO/1.mp4", "/VEDIO/2.mp4"];

const quizTemplates: QuizQuestion[][] = [
  [
    {
      id: "single-1",
      type: "single",
      prompt: "占位单选题：本节语法重点对应哪一项？",
      options: ["语法点 A", "语法点 B", "语法点 C", "语法点 D"],
      answer: ["1"],
    },
    {
      id: "fill-1",
      type: "fill",
      prompt: "占位填空题：请填写本节的核心表达。",
      answer: ["示例答案"],
    },
  ],
  [
    {
      id: "multiple-1",
      type: "multiple",
      prompt: "占位多选题：请选择本节需要重点复习的两项。",
      options: ["发音", "句型", "词汇", "语序"],
      answer: ["0", "2"],
    },
    {
      id: "single-2",
      type: "single",
      prompt: "占位单选题：本节课后检测的推荐顺序是什么？",
      options: ["先作业后看视频", "先视频后作业", "只做作业", "只看视频"],
      answer: ["1"],
    },
  ],
  [
    {
      id: "fill-2",
      type: "fill",
      prompt: "占位填空题：写出本节的一个关键词。",
      answer: ["关键词"],
    },
    {
      id: "single-3",
      type: "single",
      prompt: "占位单选题：通过要求后才能做什么？",
      options: ["进入作业", "跳过本节", "解锁全部课程", "直接结课"],
      answer: ["0"],
    },
  ],
];

const buildHomework = (index: number): HomeworkDefinition => {
  const mode = index % 3;

  if (mode === 0) {
    return {
      type: "recording",
      title: "课后录音作业",
      description: "提交一段录音文件。当前为占位作业，后续可替换为真实朗读要求。",
      accept: ".mp3,.wav,.m4a,.aac",
    };
  }

  if (mode === 1) {
    return {
      type: "pdf",
      title: "课后 PDF 作业",
      description: "提交一份 PDF 文件。当前为占位作业，后续可替换为讲义、笔记或写作任务。",
      accept: ".pdf",
    };
  }

  return {
    type: "quiz",
    title: "课后测验",
    description: "完成 quiz 后才能进入下一节，支持单选、多选和填空。",
    quizQuestions: quizTemplates[index % quizTemplates.length],
  };
};

const buildVideoUnits = (
  phaseId: string,
  count: number,
  titleBuilder: (index: number) => string,
  descriptionBuilder: (index: number) => string,
): CourseUnitDefinition[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${phaseId}-${index + 1}`,
    type: "video",
    title: titleBuilder(index + 1),
    description: descriptionBuilder(index + 1),
    videoUrl: PLACEHOLDER_VIDEOS[index % PLACEHOLDER_VIDEOS.length],
    minimumWatchRatio: 0.7,
    homework: buildHomework(index),
  }));

/**
 * 从 API 加载考试单元列表
 * 返回的单元可以直接用于构建梯度学习的考试阶段
 */
export const fetchExamUnits = async (): Promise<{
  topik1Units: ClientExamUnit[];
  topik2Units: ClientExamUnit[];
}> => {
  try {
    const response = await fetch("/api/exams/list");
    const data = await response.json();
    if (!response.ok || !data.exams) {
      console.warn("Failed to load exams for ladder curriculum");
      return { topik1Units: [], topik2Units: [] };
    }

    const exams: Array<{
      id: string;
      title: string;
      meta?: { level?: string } | null;
      questionCount?: number;
      hasPdf?: boolean;
    }> = data.exams;

    // 根据试卷级别分类
    const topik1Units: ClientExamUnit[] = [];
    const topik2Units: ClientExamUnit[] = [];

    exams.forEach((exam, index) => {
      const level = (exam.meta?.level ?? "").toUpperCase();
      const isTopik2 = level.includes("TOPIK II") || level.includes("II");
      
      // 如果无法从元数据判断，尝试从标题或 ID 推断
      const fallbackIsTopik2 = 
        exam.title.toUpperCase().includes("TOPIK II") ||
        exam.title.toUpperCase().includes("中级") ||
        exam.title.toUpperCase().includes("高级") ||
        exam.id.toUpperCase().includes("TOPIK2") ||
        exam.id.toUpperCase().includes("II");

      const isLevel2 = isTopik2 || fallbackIsTopik2;

      const unit: ClientExamUnit = {
        id: `exam-${exam.id}`,
        type: "exam",
        title: exam.title,
        description: isLevel2
          ? "完成这套 TOPIK II 真题中的听力与阅读选择题，写作 51~54 放在后续写作阶段。"
          : "完成整套 TOPIK I 真题，系统会记录你的作答进度和得分。",
        examLevel: isLevel2 ? "TOPIK II" : "TOPIK I",
        examMode: isLevel2 ? "choice-only" : "full",
        examId: exam.id,
      };

      if (isLevel2) {
        topik2Units.push(unit);
      } else {
        topik1Units.push(unit);
      }
    });

    return { topik1Units, topik2Units };
  } catch (error) {
    console.error("Error fetching exam units:", error);
    return { topik1Units: [], topik2Units: [] };
  }
};

/**
 * 在客户端将考试单元转换为课程单元格式
 */
export const convertExamUnitToCourseUnit = (examUnit: ClientExamUnit): CourseUnitDefinition => ({
  id: examUnit.id,
  type: "exam",
  title: examUnit.title,
  description: examUnit.description,
  examLevel: examUnit.examLevel,
  examMode: examUnit.examMode,
});

export const ladderCurriculum: CoursePhaseDefinition[] = [
  {
    id: "intro",
    title: "入门单元",
    description: "先完成入门视频：入门单元 1 个视频、韩语 40 音 2 个视频、音变现象 1 个视频。",
    completionRule: "all",
    units: [
      {
        id: "intro-1",
        type: "video",
        title: "入门单元视频",
        description: "课程导航与学习方法介绍。",
        videoUrl: PLACEHOLDER_VIDEOS[0],
        minimumWatchRatio: 0.7,
        homework: buildHomework(0),
      },
      {
        id: "intro-2",
        type: "video",
        title: "韩语 40 音 1",
        description: "韩语元音与辅音入门。",
        videoUrl: PLACEHOLDER_VIDEOS[1],
        minimumWatchRatio: 0.7,
        homework: buildHomework(1),
      },
      {
        id: "intro-3",
        type: "video",
        title: "韩语 40 音 2",
        description: "收音与复合音巩固。",
        videoUrl: PLACEHOLDER_VIDEOS[0],
        minimumWatchRatio: 0.7,
        homework: buildHomework(2),
      },
      {
        id: "intro-4",
        type: "video",
        title: "音变现象",
        description: "连音、鼻音化、紧音化等基础现象。",
        videoUrl: PLACEHOLDER_VIDEOS[1],
        minimumWatchRatio: 0.7,
        homework: buildHomework(3),
      },
    ],
  },
  {
    id: "grammar-1",
    title: "TOPIK 初级语法 1 级",
    description: "共 20 个视频。每看完一节且完成对应作业，才能进入下一节。",
    completionRule: "all",
    units: buildVideoUnits(
      "grammar-1",
      20,
      (index) => `TOPIK 初级语法 1 级 · 第 ${index} 讲`,
      (index) => `一级语法占位内容 ${index}。后续可替换为真实语法点与讲义。`,
    ),
  },
  {
    id: "grammar-2",
    title: "TOPIK 初级语法 2 级",
    description: "共 20 个视频。完成后视为看完 1~2 级视频约 40 个。",
    completionRule: "all",
    units: buildVideoUnits(
      "grammar-2",
      20,
      (index) => `TOPIK 初级语法 2 级 · 第 ${index} 讲`,
      (index) => `二级语法占位内容 ${index}。后续可替换为真实语法点与讲义。`,
    ),
  },
  {
    id: "topik1-exams",
    title: "TOPIK I 真题",
    description: "刷 TOPIK I 真题，至少完成 5 套后才能进入中级阶段。试卷资源直接读取本地 exams 文件夹。",
    completionRule: "minimum-count",
    minimumCount: 5,
    units: [],
  },
  {
    id: "grammar-34",
    title: "TOPIK 3~4 级",
    description: "中级阶段约 60 个视频。",
    completionRule: "all",
    units: buildVideoUnits(
      "grammar-34",
      60,
      (index) => `TOPIK 3~4 级 · 第 ${index} 讲`,
      (index) => `中级课程占位内容 ${index}。后续可替换为真实语法与阅读/听力策略。`,
    ),
  },
  {
    id: "grammar-56",
    title: "TOPIK 5~6 级",
    description: "高级阶段约 60 个视频。完成后视为系统课程学完。",
    completionRule: "all",
    units: buildVideoUnits(
      "grammar-56",
      60,
      (index) => `TOPIK 5~6 级 · 第 ${index} 讲`,
      (index) => `高级课程占位内容 ${index}。后续可替换为真实专题课。`,
    ),
  },
  {
    id: "topik2-choice",
    title: "TOPIK II 真题选择题",
    description: "完成 TOPIK II 真题中的听力与阅读部分，即除 51~54 写作题外的所有选择题。",
    completionRule: "all",
    units: [],
  },
  {
    id: "writing-crash",
    title: "TOPIK 写作突击",
    description: "写作突击视频，相当于雅思写作班。",
    completionRule: "all",
    units: [
      {
        id: "writing-crash-1",
        type: "video",
        title: "TOPIK 写作突击视频",
        description: "写作审题、结构、素材与提分策略。",
        videoUrl: PLACEHOLDER_VIDEOS[0],
        minimumWatchRatio: 0.7,
        homework: {
          type: "quiz",
          title: "写作突击课后测验",
          description: "占位测验，后续可替换为真实写作知识点检测。",
          quizQuestions: [
            {
              id: "writing-single",
              type: "single",
              prompt: "TOPIK 写作阶段的固定题号是？",
              options: ["31-34", "41-44", "51-54", "61-64"],
              answer: ["2"],
            },
            {
              id: "writing-fill",
              type: "fill",
              prompt: "占位填空：写作批改前先完成 ____。",
              answer: ["作文"],
            },
          ],
        },
      },
    ],
  },
  {
    id: "writing-practice",
    title: "TOPIK 写作 51~54",
    description: "完成 51~54 四道写作题，然后进入老师批改环节。",
    completionRule: "all",
    units: [
      {
        id: "writing-51",
        type: "video",
        title: "写作题 51",
        description: "固定题号 51。当前用占位说明与 PDF 提交模拟。",
        videoUrl: PLACEHOLDER_VIDEOS[1],
        minimumWatchRatio: 0.7,
        homework: {
          type: "pdf",
          title: "提交 51 题作文",
          description: "请提交 51 题作文 PDF。",
          accept: ".pdf",
        },
      },
      {
        id: "writing-52",
        type: "video",
        title: "写作题 52",
        description: "固定题号 52。当前用占位说明与 PDF 提交模拟。",
        videoUrl: PLACEHOLDER_VIDEOS[0],
        minimumWatchRatio: 0.7,
        homework: {
          type: "pdf",
          title: "提交 52 题作文",
          description: "请提交 52 题作文 PDF。",
          accept: ".pdf",
        },
      },
      {
        id: "writing-53",
        type: "video",
        title: "写作题 53",
        description: "固定题号 53。当前用占位说明与 PDF 提交模拟。",
        videoUrl: PLACEHOLDER_VIDEOS[1],
        minimumWatchRatio: 0.7,
        homework: {
          type: "pdf",
          title: "提交 53 题作文",
          description: "请提交 53 题作文 PDF。",
          accept: ".pdf",
        },
      },
      {
        id: "writing-54",
        type: "video",
        title: "写作题 54",
        description: "固定题号 54。当前用占位说明与 PDF 提交模拟。",
        videoUrl: PLACEHOLDER_VIDEOS[0],
        minimumWatchRatio: 0.7,
        homework: {
          type: "pdf",
          title: "提交 54 题作文",
          description: "请提交 54 题作文 PDF。",
          accept: ".pdf",
        },
      },
      {
        id: "writing-review",
        type: "review",
        title: "老师批改作文",
        description: "作文提交后进入老师修改/反馈阶段。当前为流程占位，可先人工确认完成。",
      },
    ],
  },
  {
    id: "graduation",
    title: "完成课程",
    description: "所有阶段完成后，到达结课节点。",
    completionRule: "all",
    units: [
      {
        id: "graduation-1",
        type: "complete",
        title: "课程完成",
        description: "至此完成整套学习流程。",
      },
    ],
  },
];
