import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useAuthGuard } from "../hooks/useAuthGuard";

const ROLE_LABEL: Record<string, string> = {
  STUDENT: "普通用户",
  TEACHER: "教师",
  CREATOR: "博主",
};

const UserPage = () => {
  const { logout } = useAuth();
  const { user, initializing } = useAuthGuard();
  const [profile, setProfile] = useState({ nickname: "韩语小行星", goal: "通过 TOPIK II" });
  const [message, setMessage] = useState<string | null>(null);

  // 显示加载状态，而不是直接返回 null，避免 hooks 调用不一致的问题
  if (initializing) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-warm-text-sub">加载中...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-warm-text-sub">请先登录</p>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setMessage("资料已更新（示例，无真实写入）");
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-warm-text">用户中心</h1>
          <p className="text-warm-text-sub/70 text-sm">查看个人信息、权限等级与学习进度。</p>
        </div>
        <button onClick={logout} className="text-sm text-[#E2A946] underline">
          退出账号
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div
          className="bg-white rounded-2xl border border-warm-peach/20 p-5 space-y-4"
          style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}
        >
          <h3 className="font-semibold text-warm-text">基本信息</h3>
          <p className="text-sm text-warm-text-sub/80">邮箱：{user?.email}</p>
          <p className="text-sm text-warm-text-sub/80">积分：{user?.points ?? 0}</p>
          <p className="text-sm text-warm-text-sub/80">
            权限等级：
            <span className="inline-block ml-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#E2A946]/15 text-[#E2A946]">
              {ROLE_LABEL[user?.role ?? ""] ?? "普通用户"}
            </span>
          </p>
        </div>
        <form
          className="bg-white rounded-2xl border border-warm-peach/20 p-5 space-y-4"
          style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}
          onSubmit={handleSubmit}
        >
          <h3 className="font-semibold text-warm-text">修改资料</h3>
          <div>
            <label className="block text-xs text-warm-text-sub/70">昵称</label>
            <input
              value={profile.nickname}
              onChange={(e) => setProfile({ ...profile, nickname: e.target.value })}
              className="mt-1 w-full border border-warm-peach/30 rounded-md px-3 py-2 focus:border-[#E2A946] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-warm-text-sub/70">学习目标</label>
            <input
              value={profile.goal}
              onChange={(e) => setProfile({ ...profile, goal: e.target.value })}
              className="mt-1 w-full border border-warm-peach/30 rounded-md px-3 py-2 focus:border-[#E2A946] focus:outline-none"
            />
          </div>
          <button className="px-4 py-2 bg-[#E2A946] text-white rounded-md" type="submit">
            保存（示例）
          </button>
          {message && <p className="text-xs text-green-600">{message}</p>}
        </form>
      </div>
      <div
        className="bg-white rounded-2xl border border-warm-peach/20 p-5"
        style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}
      >
        <h3 className="font-semibold text-warm-text mb-2">学习进度</h3>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 border border-warm-peach/20 rounded-lg text-center">
            <p className="text-3xl font-bold text-[#E2A946]">—</p>
            <p className="text-warm-text-sub/70">梯度学习进度</p>
            <p className="text-xs text-warm-text-sub/50 mt-1">暂无数据</p>
          </div>
          <div className="p-4 border border-warm-peach/20 rounded-lg text-center">
            <p className="text-3xl font-bold text-[#E2A946]">—</p>
            <p className="text-warm-text-sub/70">单词学习进度</p>
            <p className="text-xs text-warm-text-sub/50 mt-1">暂无数据</p>
          </div>
          <div className="p-4 border border-warm-peach/20 rounded-lg text-center">
            <p className="text-3xl font-bold text-emerald-500">—</p>
            <p className="text-warm-text-sub/70">每日视频进度</p>
            <p className="text-xs text-warm-text-sub/50 mt-1">暂无数据</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UserPage;


