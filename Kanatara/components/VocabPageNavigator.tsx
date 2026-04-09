import { useEffect, useState } from "react";

interface PageNavigatorProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const VocabPageNavigator: React.FC<PageNavigatorProps> = ({ currentPage, totalPages, onPageChange }) => {
  const [inputValue, setInputValue] = useState(String(currentPage));

  useEffect(() => {
    setInputValue(String(currentPage));
  }, [currentPage]);

  const handleJump = () => {
    const pageNum = parseInt(inputValue, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      onPageChange(pageNum);
    } else {
      alert(`请输入 1-${totalPages} 之间的页码`);
    }
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="px-3 py-1 bg-white border border-warm-peach/30 rounded-lg disabled:opacity-50"
      >
        上一页
      </button>
      <input
        type="number"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleJump()}
        min={1}
        max={totalPages}
        className="w-16 px-2 py-1 border border-warm-peach/30 rounded-lg text-center"
      />
      <span>/ {totalPages}</span>
      <button onClick={handleJump} className="px-3 py-1 bg-[#E2A946] text-white rounded-lg">
        跳转
      </button>
      <button
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="px-3 py-1 bg-white border border-warm-peach/30 rounded-lg disabled:opacity-50"
      >
        下一页
      </button>
    </div>
  );
};

export default VocabPageNavigator;

