export interface McqQuestion {
  id: number;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface LadderListeningQuestion {
  id: number;
  audioUrl: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

// 新增作业类型接口
export interface HomeworkAssignment {
  id: number;
  title: string;
  type: 'recording' | 'pdf' | 'quiz'; // 录音、PDF、测验
  description: string;
  instruction?: string; // 额外说明
  quizQuestions?: McqQuestion[]; // 如果是测验类型，包含问题
}

export interface Unit {
  id: number;
  title: string;
  videoUrl: string;
  pptSlides?: string[];
  readingQuestion?: McqQuestion; // 保留原有功能
  listeningQuestion?: LadderListeningQuestion; // 保留原有功能
  homework?: HomeworkAssignment; // 新增作业属性
  // For Phase 7 writing task
  writingTask?: TopikWritingTask;
}

export interface Phase {
  id: number;
  title: string;
  description: string;
  units: Unit[];
  unlockCondition?: {
    type: "previous_phase" | "exam_count";
    count?: number;
  };
}

export const curriculumPhases: Phase[] = [
  {
    id: 1,
    title: "Phase 1: 入门",
    description: "韩语四十音与音变现象，零基础入门。",
    units: [
      {
        id: 101,
        title: "韩语四十音 (上)",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["元音表", "辅音表"],
        readingQuestion: {
          id: 1001,
          question: "‘ㅏ’的发音是？",
          options: ["a", "o", "u", "i"],
          answerIndex: 0,
          explanation: "ㅏ 发音为 a",
        },
        homework: {
          id: 1010,
          title: "四十音练习",
          type: 'recording',
          description: "录制自己朗读四十音的音频",
          instruction: "请逐个朗读元音和辅音，确保发音清晰准确"
        }
      },
      {
        id: 102,
        title: "韩语四十音 (下)",
        videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
        pptSlides: ["收音", "复合元音"],
        readingQuestion: {
          id: 1002,
          question: "‘ㄱ’在词首的发音接近？",
          options: ["k", "g", "n", "m"],
          answerIndex: 0,
          explanation: "词首发音较轻，接近 k",
        },
        homework: {
          id: 1020,
          title: "四十音练习",
          type: 'recording',
          description: "录制自己朗读四十音的音频",
          instruction: "请逐个朗读复合元音和收音，确保发音清晰准确"
        }
      },
      {
        id: 103,
        title: "音变现象",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["连音化", "紧音化"],
        readingQuestion: {
          id: 1003,
          question: "‘같이’的实际发音是？",
          options: ["가치", "가티", "갇이", "가이"],
          answerIndex: 0,
          explanation: "腭化现象，读作 가치",
        },
        homework: {
          id: 1030,
          title: "音变现象练习",
          type: 'recording',
          description: "录制自己朗读音变词组的音频",
          instruction: "请朗读不同的音变词组，注意音变规则"
        }
      },
    ],
    unlockCondition: { type: "previous_phase" }, // Actually no condition, but consistent structure
  },
  {
    id: 2,
    title: "Phase 2: 初级语法",
    description: "TOPIK I 1-2级核心语法课程，共约40个视频。",
    units: [
      // Level 1 Content (模拟一些课程，实际应有20个左右)
      {
        id: 201,
        title: "TOPIK I 语法 1-1: 基础问候",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["你好", "再见"],
        readingQuestion: {
          id: 2001,
          question: "早上好用韩语怎么说？",
          options: ["안녕하세요", "안녕히 가세요", "미안합니다", "괜찮아요"],
          answerIndex: 0,
          explanation: "通用问候语",
        },
        homework: {
          id: 20010,
          title: "问候语练习",
          type: 'quiz',
          description: "完成问候语相关的语法练习",
          quizQuestions: [{
            id: 20011,
            question: "在正式场合，初次见面应该说？",
            options: ["안녕하세요", "안녕하십니까", "안녕", "하이"],
            answerIndex: 1,
            explanation: "正式场合应使用敬语 안녕하십니까"
          }]
        }
      },
      {
        id: 202,
        title: "TOPIK I 语法 1-2: 自我介绍",
        videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
        pptSlides: ["我是...", "来自..."],
        readingQuestion: {
          id: 2002,
          question: "‘저는 학생입니다’的意思是？",
          options: ["我是学生", "我是老师", "我是医生", "我是职员"],
          answerIndex: 0,
          explanation: "학생 = 学生",
        },
        homework: {
          id: 20020,
          title: "自我介绍练习",
          type: 'pdf',
          description: "撰写一份自我介绍文档",
          instruction: "请用韩语写一份100词左右的自我介绍，并提交PDF格式"
        }
      },
      // Level 2 Content
      {
        id: 220,
        title: "TOPIK I 语法 2-1: 购物用语",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["多少钱", "太贵了"],
        readingQuestion: {
          id: 2020,
          question: "‘얼마예요?’的意思是？",
          options: ["多少钱？", "几点了？", "在哪里？", "是谁？"],
          answerIndex: 0,
          explanation: "询问价格",
        },
        homework: {
          id: 20200,
          title: "购物对话练习",
          type: 'recording',
          description: "录制一段购物对话",
          instruction: "请录制一段在商店购物的对话，至少包含5个句子"
        }
      },
      // 添加更多语法课程以满足约40个视频的要求
      {
        id: 221,
        title: "TOPIK I 语法 2-2: 时间表达",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["几点", "日期"],
        readingQuestion: {
          id: 2021,
          question: "下午三点用韩语怎么说？",
          options: ["오후 세시", "오전 세시", "밤 세시", "아침 세시"],
          answerIndex: 0,
          explanation: "오후 = 下午",
        },
        homework: {
          id: 20210,
          title: "时间表达练习",
          type: 'quiz',
          description: "完成时间表达相关的语法练习",
          quizQuestions: [{
            id: 20211,
            question: "上午十点用韩语怎么说？",
            options: ["오전 열시", "오후 열시", "밤 열시", "아침 열시"],
            answerIndex: 0,
            explanation: "오전 = 上午"
          }]
        }
      },
      {
        id: 222,
        title: "TOPIK I 语法 2-3: 地点表达",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["在哪儿", "怎么去"],
        readingQuestion: {
          id: 2022,
          question: "学校用韩语怎么说？",
          options: ["학교", "병원", "은행", "식당"],
          answerIndex: 0,
          explanation: "학교 = 学校",
        },
        homework: {
          id: 20220,
          title: "地点表达练习",
          type: 'recording',
          description: "录制一段问路对话",
          instruction: "请录制一段在街上问路的对话，至少包含5个句子"
        }
      },
      // 可以继续添加更多语法单元以达到约40个视频
    ],
    unlockCondition: { type: "previous_phase" },
  },
  {
    id: 3,
    title: "Phase 3: TOPIK I 真题演练",
    description: "完成至少5套TOPIK I真题以解锁下一阶段。",
    units: [
      {
        id: 301,
        title: "TOPIK I 2024年真题",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["考试技巧", "重点难点"],
        readingQuestion: {
          id: 3001,
          question: "TOPIK I 主要考察什么能力？",
          options: ["听力和阅读", "写作和口语", "听力和写作", "阅读和口语"],
          answerIndex: 0,
          explanation: "TOPIK I 包括听力和阅读两部分",
        },
        homework: {
          id: 30010,
          title: "TOPIK I 模拟考试",
          type: 'quiz',
          description: "完成一套完整的TOPIK I 模拟考试",
          instruction: "请认真完成模拟考试，系统将自动评分",
          quizQuestions: [
            {
              id: 30011,
              question: "TOPIK I 听力部分大约多长时间？",
              options: ["约40分钟", "约60分钟", "约80分钟", "约100分钟"],
              answerIndex: 0,
              explanation: "TOPIK I 听力部分约40分钟"
            },
            {
              id: 30012,
              question: "TOPIK I 阅读部分有多少道题？",
              options: ["25道", "30道", "35道", "40道"],
              answerIndex: 1,
              explanation: "TOPIK I 阅读部分有30道题"
            }
          ]
        }
      },
      {
        id: 302,
        title: "TOPIK I 2023年真题",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["考试技巧", "重点难点"],
        readingQuestion: {
          id: 3002,
          question: "TOPIK I 分为几个等级？",
          options: ["2个", "3个", "4个", "6个"],
          answerIndex: 0,
          explanation: "TOPIK I 分为1、2级",
        },
        homework: {
          id: 30020,
          title: "TOPIK I 模拟考试",
          type: 'quiz',
          description: "完成一套完整的TOPIK I 模拟考试",
          instruction: "请认真完成模拟考试，系统将自动评分",
          quizQuestions: [
            {
              id: 30021,
              question: "TOPIK I 最低等级是多少？",
              options: ["1级", "2级", "3级", "4级"],
              answerIndex: 0,
              explanation: "TOPIK I 包括1级和2级"
            }
          ]
        }
      },
      // 可以继续添加更多年份的真题
    ],
    unlockCondition: { type: "exam_count", count: 5 },
  },
  {
    id: 4,
    title: "Phase 4: 中级进阶",
    description: "TOPIK II 3-4级进阶课程，约60个视频。",
    units: [
      {
        id: 401,
        title: "TOPIK II 语法 3-1: 连接词尾",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["-지만", "-아서/어서"],
        readingQuestion: {
          id: 4001,
          question: "表示原因的连接词是？",
          options: ["-아서", "-지만", "-고", "-면서"],
          answerIndex: 0,
          explanation: "-아서/어서 表示原因",
        },
        homework: {
          id: 40010,
          title: "连接词尾练习",
          type: 'quiz',
          description: "完成连接词尾相关的语法练习",
          quizQuestions: [{
            id: 40011,
            question: "表示转折的连接词是？",
            options: ["-아서", "-지만", "-고", "-면서"],
            answerIndex: 1,
            explanation: "-지만 表示转折"
          }]
        }
      },
      // 可以继续添加更多中级课程
    ],
    unlockCondition: { type: "previous_phase" },
  },
  {
    id: 5,
    title: "Phase 5: 高级冲刺",
    description: "TOPIK II 5-6级高级课程，约60个视频。",
    units: [
      {
        id: 501,
        title: "TOPIK II 语法 5-1: 商务韩语",
        videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
        pptSlides: ["会议用语", "邮件格式"],
        readingQuestion: {
          id: 5001,
          question: "正式场合表示‘谢谢’？",
          options: ["감사합니다", "고마워", "땡큐", "감사"],
          answerIndex: 0,
          explanation: "最正式的表达",
        },
        homework: {
          id: 50010,
          title: "商务韩语练习",
          type: 'pdf',
          description: "撰写一封商务邮件",
          instruction: "请用韩语写一封正式的商务邮件，并提交PDF格式"
        }
      },
      // 可以继续添加更多高级课程
    ],
    unlockCondition: { type: "previous_phase" },
  },
  {
    id: 6,
    title: "Phase 6: TOPIK II 实战 (听力/阅读)",
    description: "TOPIK II 听力与阅读强化训练。",
    units: [
      {
        id: 601,
        title: "TOPIK II 2024年听力真题",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["听力技巧", "答题策略"],
        readingQuestion: {
          id: 6001,
          question: "TOPIK II 听力部分大约多长时间？",
          options: ["约40分钟", "约60分钟", "约80分钟", "约100分钟"],
          answerIndex: 1,
          explanation: "TOPIK II 听力部分约60分钟"
        },
        homework: {
          id: 60010,
          title: "TOPIK II 听力模拟考试",
          type: 'quiz',
          description: "完成TOPIK II 听力部分模拟考试",
          instruction: "请认真完成听力模拟考试，系统将自动评分",
          quizQuestions: [
            {
              id: 60011,
              question: "TOPIK II 听力部分有多少道题？",
              options: ["50道", "30道", "25道", "70道"],
              answerIndex: 0,
              explanation: "TOPIK II 听力部分有50道题"
            }
          ]
        }
      },
      {
        id: 602,
        title: "TOPIK II 2024年阅读真题",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["阅读技巧", "答题策略"],
        readingQuestion: {
          id: 6002,
          question: "TOPIK II 阅读部分大约多长时间？",
          options: ["70分钟", "60分钟", "50分钟", "40分钟"],
          answerIndex: 0,
          explanation: "TOPIK II 阅读部分约70分钟"
        },
        homework: {
          id: 60020,
          title: "TOPIK II 阅读模拟考试",
          type: 'quiz',
          description: "完成TOPIK II 阅读部分模拟考试",
          instruction: "请认真完成阅读模拟考试，系统将自动评分",
          quizQuestions: [
            {
              id: 60021,
              question: "TOPIK II 阅读部分有多少道题？",
              options: ["50道", "30道", "25道", "70道"],
              answerIndex: 0,
              explanation: "TOPIK II 阅读部分有50道题"
            }
          ]
        }
      },
      // 可以继续添加更多真题
    ],
    unlockCondition: { type: "previous_phase" },
  },
  {
    id: 7,
    title: "Phase 7: 写作专项",
    description: "写作突击视频与真题演练，包括51-54号写作题。",
    units: [
      {
        id: 701,
        title: "写作突击视频",
        videoUrl: "https://www.w3schools.com/html/movie.mp4",
        pptSlides: ["小作文模板", "大作文逻辑"],
        readingQuestion: {
          id: 7001,
          question: "写作中最重要的是？",
          options: ["逻辑清晰", "字数多", "词汇难", "字迹工整"],
          answerIndex: 0,
          explanation: "逻辑是核心",
        },
        homework: {
          id: 70010,
          title: "写作练习",
          type: 'pdf',
          description: "完成写作题51-54号的练习",
          instruction: "请选择一道写作题，完成写作并提交PDF文档"
        }
      },
      {
        id: 702,
        title: "写作题51号练习",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["图表描述技巧", "数据解读方法"],
        readingQuestion: {
          id: 7002,
          question: "51号写作题通常是什么类型？",
          options: ["图表描述", "议论文", "书信", "日记"],
          answerIndex: 0,
          explanation: "51号题通常是图表描述题",
        },
        homework: {
          id: 70020,
          title: "51号写作题",
          type: 'pdf',
          description: "完成51号写作题练习",
          instruction: "请根据提供的图表完成写作，并提交PDF文档"
        }
      },
      {
        id: 703,
        title: "写作题52号练习",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["议论文结构", "论证方法"],
        readingQuestion: {
          id: 7003,
          question: "52号写作题通常是什么类型？",
          options: ["图表描述", "议论文", "书信", "日记"],
          answerIndex: 1,
          explanation: "52号题通常是议论文题",
        },
        homework: {
          id: 70030,
          title: "52号写作题",
          type: 'pdf',
          description: "完成52号写作题练习",
          instruction: "请根据话题完成议论文写作，并提交PDF文档"
        }
      },
      {
        id: 704,
        title: "写作题53号练习",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["实用文书", "格式要求"],
        readingQuestion: {
          id: 7004,
          question: "53号写作题通常是什么类型？",
          options: ["图表描述", "议论文", "书信", "日记"],
          answerIndex: 2,
          explanation: "53号题通常是书信或通知类实用文书",
        },
        homework: {
          id: 70040,
          title: "53号写作题",
          type: 'pdf',
          description: "完成53号写作题练习",
          instruction: "请根据要求完成实用文书写作，并提交PDF文档"
        }
      },
      {
        id: 705,
        title: "写作题54号练习",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        pptSlides: ["综合论述", "深度分析"],
        readingQuestion: {
          id: 7005,
          question: "54号写作题通常是什么类型？",
          options: ["图表描述", "议论文", "书信", "综合性深度论述"],
          answerIndex: 3,
          explanation: "54号题通常是综合性深度论述题",
        },
        homework: {
          id: 70050,
          title: "54号写作题",
          type: 'pdf',
          description: "完成54号写作题练习",
          instruction: "请根据话题完成综合性深度论述，并提交PDF文档"
        }
      },
    ],
    unlockCondition: { type: "previous_phase" },
  },
];

export interface TopikQuestionSet {
  id: string;
  title: string;
  type: "听力" | "写作";
  duration: string;
  year: string;
}

export const topikQuestionSets: TopikQuestionSet[] = [
  { id: "listening-2024a", title: "2024 TOPIK II 听力 A卷", type: "听力", duration: "60分钟", year: "2024" },
  { id: "listening-2023b", title: "2023 TOPIK I 听力 B卷", type: "听力", duration: "40分钟", year: "2023" },
  { id: "writing-2024", title: "2024 TOPIK II 写作", type: "写作", duration: "50分钟", year: "2024" },
];

export interface TopikListeningQuestion extends LadderListeningQuestion {
  difficulty: "初级" | "中级" | "高级";
  reference: string;
}

export const topikListeningQuestions: TopikListeningQuestion[] = [
  {
    id: 1,
    audioUrl: "https://www.w3schools.com/html/horse.mp3",
    prompt: "听对话，选择两人明天要做的事情。",
    options: ["参加音乐会", "去市场", "看电影", "上网课"],
    answerIndex: 3,
    explanation: "录音中提到在线课程。",
    difficulty: "初级",
    reference: "TOPIK I 2023-1",
  },
  {
    id: 2,
    audioUrl: "https://www2.cs.uic.edu/~i101/SoundFiles/CantinaBand60.wav",
    prompt: "听新闻，选择正确的主要内容。",
    options: ["天气预报", "环保政策", "音乐节", "交通拥堵"],
    answerIndex: 1,
    explanation: "强调减少塑料使用。",
    difficulty: "中级",
    reference: "TOPIK II 2022-2",
  },
  {
    id: 3,
    audioUrl: "https://www2.cs.uic.edu/~i101/SoundFiles/StarWars60.wav",
    prompt: "听讲座，推断教授的建议。",
    options: ["延长截止", "缩短考试", "增加作业", "取消报告"],
    answerIndex: 0,
    explanation: "教授提到给予更多时间。",
    difficulty: "高级",
    reference: "TOPIK II 2021-1",
  },
  {
    id: 4,
    audioUrl: "https://www2.cs.uic.edu/~i101/SoundFiles/PinkPanther30.wav",
    prompt: "听商务电话，选择对方最关心的问题。",
    options: ["价格", "交期", "质量", "售后"],
    answerIndex: 1,
    explanation: "对方 repeatedly 提问什么时候交货。",
    difficulty: "高级",
    reference: "TOPIK II 模拟",
  },
];

export const topikReadingQuestions: McqQuestion[] = [
  {
    id: 11,
    question: "选择与画线词意思最接近的一项：학생들이 열정적으로 참여했다.",
    options: ["정성껏", "조용히", "억지로", "천천히"],
    answerIndex: 0,
    explanation: "열정적으로=充满热情地。",
  },
  {
    id: 12,
    question: "根据短文内容，作者最想强调的是？",
    options: ["环保的重要性", "旅行的意义", "工作的价值", "友情的可贵"],
    answerIndex: 0,
    explanation: "段落多次提到环境保护。",
  },
];

export interface TopikWritingTask {
  id: number;
  title: string;
  instructions: string;
  referenceYear: string;
  placeholder: string;
}

export const topikWritingTasks: TopikWritingTask[] = [
  {
    id: 301,
    title: "图表描述（留学生兼职比例）",
    instructions: "150~200字，描述图表趋势并提出看法。",
    referenceYear: "TOPIK II 2024",
    placeholder: "请描述图表，并分析原因与建议……",
  },
  {
    id: 302,
    title: "观点写作：线上学习是否有效",
    instructions: "200~250字，需包含个人经验和改进建议。",
    referenceYear: "TOPIK II 2023",
    placeholder: "提出观点-列举依据-总结……",
  },
];

export const essayPrompt = topikWritingTasks[0];

export interface VocabWord {
  id: number;
  word: string;
  translation: string;
  example: string;
  mastered: boolean;
  level: "初级" | "中级" | "高级";
}

export const vocabWords: VocabWord[] = [
  { id: 1, word: "안녕하세요", translation: "你好", example: "안녕하세요? 저는 민지예요.", mastered: true, level: "初级" },
  { id: 2, word: "감사하다", translation: "感谢", example: "도움에 감사해요.", mastered: false, level: "初级" },
  { id: 3, word: "도전", translation: "挑战", example: "새로운 도전을 시작했어요.", mastered: false, level: "中级" },
  { id: 4, word: "창의적", translation: "有创意的", example: "창의적인 아이디어가 필요해요.", mastered: false, level: "高级" },
];

export interface ReviewPlan {
  date: string;
  words: string[];
  tip: string;
}

export const reviewPlan: ReviewPlan = {
  date: new Date().toISOString(),
  words: ["감사하다", "도전", "창의적"],
  tip: "先跟读三遍，再尝试写出例句。",
};

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  reward: number;
  completed?: boolean;
}

export const dailyTasks: DailyTask[] = [
  { id: "t1", title: "背 5 个新单词", description: "使用词汇模块完成", reward: 10 },
  { id: "t2", title: "完成 1 篇作文", description: "在真题模块提交写作", reward: 20 },
  { id: "t3", title: "跟读视频片段", description: "视频模块录音一次", reward: 15 },
];

export interface LeaderboardEntry {
  id: number;
  nickname: string;
  points: number;
}

export const leaderboard: LeaderboardEntry[] = [
  { id: 1, nickname: "어학달인", points: 280 },
  { id: 2, nickname: "SeoulRunner", points: 245 },
  { id: 3, nickname: "TOPIKHunter", points: 223 },
];

export const inviteCodePool = ["KANATARA-2025", "K-ALPHA-001", "HALLYU-CLUB"];