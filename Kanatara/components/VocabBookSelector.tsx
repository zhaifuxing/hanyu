import { useState } from "react";

export type VocabBook = {
  id: string;
  title: string;
  files: string[];
  total: number;
  units: string[];
};

export interface VocabBookSelectorProps {
  books: VocabBook[];
  selectedBookId?: string;
  selectedUnit?: string;
  onBookSelect: (bookId: string) => void;
  onUnitSelect: (unit?: string) => void;
}

export const VocabBookSelector: React.FC<VocabBookSelectorProps> = ({
  books,
  selectedBookId,
  selectedUnit,
  onBookSelect,
  onUnitSelect,
}) => {
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);

  // 按系列分组（根据文件夹名称）
  const groupedBooks = books.reduce((acc, book) => {
    // 简单处理：假设 ID 包含系列信息
    const series = book.id.split(/[\\/]/)[0] || book.id;
    if (!acc[series]) {
      acc[series] = [];
    }
    acc[series].push(book);
    return acc;
  }, {} as Record<string, VocabBook[]>);

  const handleBookClick = (bookId: string) => {
    onBookSelect(bookId);
    onUnitSelect(undefined); // 重置 Unit 选择
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-warm-peach/20 p-6">
      <h2 className="text-xl font-bold text-warm-text mb-4">选择词书</h2>
      
      <div className="space-y-3">
        {Object.entries(groupedBooks).map(([seriesName, seriesBooks]) => (
          <div key={seriesName} className="border border-warm-peach/20 rounded-lg overflow-hidden">
            {/* 系列标题 */}
            <button
              onClick={() => setExpandedSeries(expandedSeries === seriesName ? null : seriesName)}
              className="w-full px-4 py-3 bg-[#FFF9F5] flex items-center justify-between hover:bg-[#FFF5EE] transition-colors"
            >
              <span className="font-semibold text-warm-text">{seriesName}</span>
              <svg
                className={`w-5 h-5 text-warm-text-sub transition-transform ${
                  expandedSeries === seriesName ? "rotate-180" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {/* 系列下的书籍 */}
            {expandedSeries === seriesName && (
              <div className="p-4 bg-white space-y-2">
                {seriesBooks.map((book) => (
                  <div key={book.id} className="border border-warm-peach/10 rounded-lg">
                    {/* 书籍标题 */}
                    <button
                      onClick={() => handleBookClick(book.id)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${
                        selectedBookId === book.id && !selectedUnit
                          ? "bg-[#E2A946]/10 text-[#E2A946]"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div>
                        <div className="font-medium">{book.title}</div>
                        <div className="text-xs text-warm-text-sub/50 mt-1">
                          {book.total} 词 · {book.units.length} 个单元
                        </div>
                      </div>
                      {selectedBookId === book.id && !selectedUnit && (
                        <span className="text-xs bg-[#E2A946] text-white px-2 py-1 rounded-full">
                          全书浏览
                        </span>
                      )}
                    </button>
                    
                    {/* Unit 列表 */}
                    {(selectedBookId === book.id || expandedSeries === seriesName) && book.units.length > 0 && (
                      <div className="px-4 pb-3 pt-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        <button
                          onClick={() => {
                            onBookSelect(book.id);
                            onUnitSelect(undefined);
                          }}
                          className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                            selectedBookId === book.id && !selectedUnit
                              ? "bg-[#E2A946] text-white border-[#E2A946]"
                              : "border-warm-peach/30 hover:border-[#E2A946]"
                          }`}
                        >
                          📖 全书浏览
                        </button>
                        {book.units.map((unit) => (
                          <button
                            key={unit}
                            onClick={() => {
                              onBookSelect(book.id);
                              onUnitSelect(unit);
                            }}
                            className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                              selectedBookId === book.id && selectedUnit === unit
                                ? "bg-[#E2A946] text-white border-[#E2A946]"
                                : "border-warm-peach/30 hover:border-[#E2A946]"
                            }`}
                          >
                            {unit.replace(/_/g, " ").replace(/unit\s*/i, "Unit ")}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default VocabBookSelector;
