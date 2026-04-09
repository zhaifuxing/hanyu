import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import { NAV_ITEMS, TEACHER_EMAILS } from "@/config/nav";

interface NavBarProps {
  setShowHandwritingPad?: (show: boolean) => void;
}

export const NavBar: React.FC<NavBarProps> = ({ setShowHandwritingPad }) => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isTeacher = !!user && TEACHER_EMAILS.includes(user.email);
  const isCreator = user?.role === "CREATOR";

  const filteredNavItems = NAV_ITEMS.filter((item) => {
    if (item.teacherOnly && !isTeacher) return false;
    if (item.creatorOnly && !isCreator) return false;
    return true;
  });

  return (
    <header className="bg-white sticky top-0 z-30" style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.04)" }}>
      <div className="w-full px-6 lg:px-12 py-4 flex items-center justify-between relative">
        <Link href="/">
          <span className="text-xl font-semibold text-[#E2A946] pl-8 md:pl-0">Kanatara</span>
        </Link>

        <nav className="hidden md:flex gap-6 text-base font-medium">
          {filteredNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2 rounded-lg transition-colors ${
                router.pathname === item.href ? "bg-[#E2A946]/10 text-[#E2A946]" : "text-warm-text-sub hover:text-[#E2A946]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-warm-text-sub/70 hidden sm:inline">{user.email}</span>
              {isTeacher && <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">教师</span>}
              {isCreator && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">博主</span>}
              <button onClick={logout} className="px-4 py-2 bg-[#FFF5EE] hover:bg-warm-peach/20 text-warm-text-sub rounded-lg transition-colors">
                退出
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-warm-text-sub hover:text-[#E2A946] transition-colors">
                登录
              </Link>
              <Link href="/register" className="px-4 py-2 bg-[#E2A946] text-white rounded-lg hover:bg-[#D49B38] transition-colors">
                注册
              </Link>
            </>
          )}

          {setShowHandwritingPad && (
            <button
              onClick={() => setShowHandwritingPad(true)}
              className="ml-2 px-3 py-2 bg-warm-mint text-warm-text rounded-lg hover:bg-warm-mint/80 transition-colors"
              aria-label="打开手写板"
            >
              ✎
            </button>
          )}
        </div>

        <div className="md:hidden flex items-center absolute left-4 top-4">
          <button className="text-warm-text-sub" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label={isMenuOpen ? "关闭菜单" : "打开菜单"}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-white" style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}>
          <nav className="flex flex-col gap-2 p-4 text-sm font-medium">
            {filteredNavItems.map((item) => (
              <button
                key={item.href}
                className={`text-left px-3 py-2 rounded-lg transition-colors ${
                  router.pathname === item.href ? "bg-[#E2A946]/10 text-[#E2A946]" : "text-warm-text-sub hover:text-[#E2A946]"
                }`}
                onClick={() => {
                  setIsMenuOpen(false);
                  router.push(item.href);
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

export default NavBar;

