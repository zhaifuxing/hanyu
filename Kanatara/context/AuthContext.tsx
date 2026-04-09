import { ReactNode, createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";

type AuthUser = {
  user_id: number;
  email: string;
  role?: string;  // 用户角色
};

type AuthContextValue = {
  user: AuthUser | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<AuthUser | null>;
  register: (payload: { email: string; password: string; inviteCode: string; role?: string }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // 检查是否启用模拟模式
    if (process.env.NEXT_PUBLIC_USE_MOCK_AUTH === 'true') {
      // 模拟用户数据，用于前端开发（默认教师账户）
      setUser({
        user_id: 1,
        email: 'teacher@kanatara.com',
        role: 'TEACHER'
      });
      setInitializing(false);
    } else {
      const loadUser = async () => {
        try {
          const res = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "include",
          });
          if (res.ok) {
            const data = await res.json();
            setUser(data.user || null);
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error("Failed to load user:", error);
          setUser(null);
        } finally {
          setInitializing(false);
        }
      };

      loadUser();
    }
  }, []);

  const login = async (email: string, password: string) => {
    // 如果启用模拟模式，则跳过 API 调用
    if (process.env.NEXT_PUBLIC_USE_MOCK_AUTH === 'true') {
      // 根据邮箱判断角色
      let role = 'STUDENT';
      if (email.includes('teacher')) {
        role = 'TEACHER';
      } else if (email.includes('admin')) {
        role = 'ADMIN';
      }
      
      const mockUser: AuthUser = {
        user_id: 1,
        email: email,
        role: role
      };
      setUser(mockUser);
      router.push("/");
      return mockUser;
    }

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    const userData: AuthUser = {
      user_id: data.user_id,
      email: data.email,
      role: data.role,
    };
    setUser(userData);

    return userData;
  };

  const register = async (payload: { email: string; password: string; inviteCode: string; role?: string }) => {
    // 如果启用模拟模式，则跳过 API 调用
    if (process.env.NEXT_PUBLIC_USE_MOCK_AUTH === 'true') {
      router.push("/login");
      return Promise.resolve();
    }
    
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    router.push("/login");
  };

  const logout = () => {
    // 如果启用模拟模式，则跳过 API 调用
    if (process.env.NEXT_PUBLIC_USE_MOCK_AUTH !== 'true') {
      document.cookie = "session_id=; Max-Age=0; path=/;";
    }
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, initializing, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
