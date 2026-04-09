import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";

type UserRole = "STUDENT" | "TEACHER" | "CREATOR";

const RegisterPage = () => {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({ 
    email: "", 
    password: "", 
    inviteCode: "KANATARA-2025",
    role: "STUDENT" as UserRole
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(form);
      setRegistered(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (registered) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl text-center" style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}>
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-[#E2A946]/10 rounded-full flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-[#E2A946]" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold mb-2 text-warm-text">注册成功！</h2>
        <p className="text-warm-text-sub/70 mb-6">您的账户已创建成功，现在可以登录使用韩语学习平台。</p>
        <div className="space-y-3">
          <Link
            href="/login"
            className="block w-full bg-[#E2A946] text-white py-2.5 rounded-lg font-medium hover:bg-[#D49B38] transition-colors"
          >
            前往登录
          </Link>
          <Link
            href="/"
            className="block w-full text-warm-text-sub/70 py-2 rounded-lg hover:text-[#E2A946] transition-colors"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-2xl" style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}>
      <h1 className="text-2xl font-bold mb-6 text-warm-text">创建账号</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-warm-text-sub/70">邮箱</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1 w-full border border-warm-peach/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E2A946] transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-sm text-warm-text-sub/70">密码</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="mt-1 w-full border border-warm-peach/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E2A946] transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-sm text-warm-text-sub/70">邀请码</label>
          <input
            value={form.inviteCode}
            onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
            className="mt-1 w-full border border-warm-peach/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E2A946] transition-colors"
            placeholder="例如：KANATARA-2025"
            required
          />
        </div>
        <div>
          <label className="block text-sm text-warm-text-sub/70 mb-2">角色选择</label>
          <div className="grid grid-cols-3 gap-3">
            {/* 学生选项 */}
            <button
              type="button"
              onClick={() => setForm({ ...form, role: "STUDENT" })}
              className={`
                flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all
                ${form.role === "STUDENT" 
                  ? "border-[#E2A946] bg-[#FFF9F5] text-[#E2A946]" 
                  : "border-warm-peach/30 hover:border-[#E2A946]/50"
                }
              `}
            >
              <svg className="w-8 h-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
              <span className="text-sm font-medium">学生</span>
            </button>
            
            {/* 教师选项 */}
            <button
              type="button"
              onClick={() => setForm({ ...form, role: "TEACHER" })}
              className={`
                flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all
                ${form.role === "TEACHER" 
                  ? "border-[#E2A946] bg-[#FFF9F5] text-[#E2A946]" 
                  : "border-warm-peach/30 hover:border-[#E2A946]/50"
                }
              `}
            >
              <svg className="w-8 h-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span className="text-sm font-medium">教师</span>
            </button>
            
            {/* 创作者选项 */}
            <button
              type="button"
              onClick={() => setForm({ ...form, role: "CREATOR" })}
              className={`
                flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all
                ${form.role === "CREATOR" 
                  ? "border-[#E2A946] bg-[#FFF9F5] text-[#E2A946]" 
                  : "border-warm-peach/30 hover:border-[#E2A946]/50"
                }
              `}
            >
              <svg className="w-8 h-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span className="text-sm font-medium">创作者</span>
            </button>
          </div>
          <p className="text-xs text-warm-text-sub/50 mt-2">
            {form.role === "STUDENT" && "学习韩语课程，记录学习进度"}
            {form.role === "TEACHER" && "管理学生学习数据，查看教学统计"}
            {form.role === "CREATOR" && "上传和管理视频课程内容"}
          </p>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button type="submit" className="w-full bg-[#E2A946] text-white py-2.5 rounded-lg font-medium hover:bg-[#D49B38] transition-colors" disabled={loading}>
          {loading ? "提交中..." : "注册"}
        </button>
      </form>
      <p className="text-sm text-warm-text-sub/60 mt-4">
        已有账号？<Link href="/login" className="text-[#E2A946] hover:underline">直接登录</Link>
      </p>
    </div>
  );
};

export default RegisterPage;
