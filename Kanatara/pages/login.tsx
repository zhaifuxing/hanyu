import { FormEvent, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";

const LoginPage = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const userData = await login(email, password);
      // 根据角色跳转不同页面
      if (userData?.role === "CREATOR") {
        router.push("/creator/studio");
      } else if (userData?.role === "TEACHER") {
        router.push("/teacher/dashboard");
      } else {
        router.push("/ladder");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-2xl" style={{ boxShadow: "0px 8px 24px rgba(0,0,0,0.06)" }}>
      <h1 className="text-2xl font-bold mb-6 text-warm-text">登录 Kanatara</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-warm-text-sub/70">邮箱</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-warm-peach/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E2A946] transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-sm text-warm-text-sub/70">密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full border border-warm-peach/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E2A946] transition-colors"
            required
          />
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#E2A946] text-white py-2.5 rounded-lg font-medium hover:bg-[#D49B38] transition-colors"
        >
          {loading ? "登录中..." : "登录"}
        </button>
      </form>
      <p className="text-sm text-warm-text-sub/60 mt-4">
        还没有账号？<Link href="/register" className="text-[#E2A946] hover:underline">立即注册</Link>
      </p>
    </div>
  );
};

export default LoginPage;
