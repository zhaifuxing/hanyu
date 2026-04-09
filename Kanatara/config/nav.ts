export interface NavItem {
  href: string;
  label: string;
  teacherOnly?: boolean;
  creatorOnly?: boolean;
}

export const TEACHER_EMAILS = ["teacher@kanatara.com", "admin@kanatara.com", "test@kanatara.com"];

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/ladder", label: "阶梯学习" },
  { href: "/exam", label: "真题练习" },
  { href: "/vocab", label: "词汇学习" },
  { href: "/video", label: "视频模块" },
  { href: "/tasks", label: "社区任务" },
  { href: "/user", label: "用户中心" },
  { href: "/assistant", label: "AI 助手" },
  { href: "/teacher", label: "教师专区", teacherOnly: true },
  { href: "/teacher/resources", label: "资源管理", teacherOnly: true },
  { href: "/creator/studio", label: "韩语博主", creatorOnly: true },
] as const;

