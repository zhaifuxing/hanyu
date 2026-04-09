import { PropsWithChildren, useState } from "react";
import { NavBar } from "./NavBar";
import HandwritingPad from './HandwritingPad';

export const Layout = ({ children }: PropsWithChildren) => {
  const [showHandwritingPad, setShowHandwritingPad] = useState(false);

  return (
    <div className="min-h-screen bg-[#FFF9F5] flex flex-col">
      <NavBar setShowHandwritingPad={setShowHandwritingPad} />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">{children}</main>
      <footer className="border-t bg-white text-center text-xs text-slate-500 py-4">
        ? {new Date().getFullYear()} Kanatara · 韩语学习实验平台
      </footer>
      
      {/* 手写板组件 */}
      <HandwritingPad 
        visible={showHandwritingPad} 
        onClose={() => setShowHandwritingPad(false)} 
      />
    </div>
  );
};

export default Layout;