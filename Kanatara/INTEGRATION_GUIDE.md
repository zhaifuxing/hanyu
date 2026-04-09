# 🚀 单词模块快速集成指南

## 修改 `pages/vocab/[bookId]/learn.tsx`

### 第 1 步：添加导入

在文件顶部添加：

```tsx
import { VocabPageNavigator } from "@/components/VocabPageNavigator";
import { VocabBookSelector } from "@/components/VocabBookSelector";
import { useVocabProgress } from "@/hooks/useVocabProgress";
import { useState, useEffect } from "react";
```

---

### 第 2 步：初始化进度管理

在组件内部添加：

```tsx
const LearnPage = () => {
  const router = useRouter();
  const { bookId, unit } = router.query; // 新增 unit 参数
  
  // 使用进度管理 Hook
  const { progress, saveProgress, markWordAsLearned } = useVocabProgress(
    typeof bookId === "string" ? bookId : ""
  );
  
  // 状态管理
  const [currentPage, setCurrentPage] = useState(progress?.currentPage || 1);
  const [selectedUnit, setSelectedUnit] = useState<string | undefined>(
    typeof unit === "string" ? unit : progress?.unit
  );
  
  // ... 其他现有代码
};
```

---

### 第 3 步：更新数据加载逻辑

修改 `useEffect` 加载数据的逻辑：

```tsx
useEffect(() => {
  if (!bookId) return;
  
  const loadWords = async () => {
    try {
      // 构建 API URL，支持 Unit 参数
      const url = `/api/vocab/book?book=${bookId}&page=${currentPage}&pageSize=${pageSize}${
        selectedUnit ? `&unit=${selectedUnit}` : ""
      }`;
      
      const res = await fetch(url);
      const data = await res.json();
      
      setWords(data.entries);
      setTotal(data.total);
      setTotalPages(Math.ceil(data.total / pageSize));
    } catch (error) {
      console.error("Failed to load words:", error);
    }
  };
  
  loadWords();
}, [bookId, currentPage, selectedUnit, pageSize]);
```

---

### 第 4 步：替换翻页器

找到原有的翻页控制区域，替换为：

```tsx
<div className="flex justify-center items-center gap-4 my-6">
  <VocabPageNavigator
    currentPage={currentPage}
    totalPages={totalPages}
    onPageChange={(newPage) => {
      setCurrentPage(newPage);
      saveProgress({ currentPage: newPage });
    }}
  />
</div>
```

---

### 第 5 步：添加词书选择界面

在页面开头添加选择逻辑：

```tsx
if (!bookId) {
  return (
    <div className="min-h-screen bg-[#FFF9F5]/50 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-warm-text mb-6">选择词书</h1>
        <VocabBookSelector
          books={books}
          onBookSelect={(id) => router.push(`/vocab/${id}/learn`)}
          onUnitSelect={(unit) => {
            if (unit) {
              router.push(`/vocab/${bookId}/learn?unit=${unit}`);
            }
          }}
        />
      </div>
    </div>
  );
}
```

---

### 第 6 步：添加 Unit 切换按钮

在页面标题下方添加：

```tsx
<div className="flex items-center justify-between mb-6">
  <div>
    <h2 className="text-2xl font-bold text-warm-text">{bookTitle}</h2>
    {selectedUnit && (
      <p className="text-sm text-warm-text-sub/70 mt-1">
        当前单元：{selectedUnit.replace(/_/g, " ")}
        <button
          onClick={() => {
            setSelectedUnit(undefined);
            saveProgress({ unit: undefined });
          }}
          className="ml-2 text-[#E2A946] hover:underline"
        >
          取消选择
        </button>
      </p>
    )}
  </div>
  
  <button
    onClick={() => router.push("/vocab")}
    className="px-4 py-2 text-sm border border-warm-peach/30 rounded-lg hover:bg-white transition-colors"
  >
    换一本书
  </button>
</div>
```

---

### 第 7 步：悬停显示中文（CSS）

在组件中添加样式类：

```tsx
<div className="word-card group relative bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all cursor-pointer">
  {/* 韩语单词 */}
  <div className="text-2xl font-bold text-warm-text mb-2">
    {word.term}
  </div>
  
  {/* 中文释义 - 默认隐藏，悬停显示 */}
  <div className="definition opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-warm-text-sub">
    {word.definition}
  </div>
  
  {/* Pad 端点击显示 - 添加 toggle 逻辑 */}
  <div 
    className={`definition ${showDefinition ? 'opacity-100' : 'opacity-0'} 
                transition-opacity duration-300`}
    onClick={() => setShowDefinition(!showDefinition)}
  >
    {word.definition}
  </div>
</div>
```

---

### 第 8 步：标记已学单词

在单词卡片上添加点击事件：

```tsx
const handleWordClick = (wordId: string) => {
  markWordAsLearned(wordId);
  // 可以添加视觉反馈，如打勾动画
};

// 在卡片上使用
<div onClick={() => handleWordClick(word.id)} className="...">
  {/* 单词内容 */}
  {progress?.learnedWords.includes(word.id) && (
    <span className="absolute top-2 right-2 text-green-500">✓</span>
  )}
</div>
```

---

### 第 9 步：添加进度提示

在页面底部添加：

```tsx
<div className="mt-8 text-center text-sm text-warm-text-sub/70">
  已学习 {progress?.learnedWords.length || 0} / {total} 词
  <button
    onClick={() => {
      if (confirm("确定要重置学习进度吗？")) {
        resetProgress();
      }
    }}
    className="ml-4 text-red-500 hover:underline"
  >
    重置进度
  </button>
</div>
```

---

## 🎯 完整示例结构

```tsx
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { VocabPageNavigator } from "@/components/VocabPageNavigator";
import { VocabBookSelector } from "@/components/VocabBookSelector";
import { useVocabProgress } from "@/hooks/useVocabProgress";

const LearnPage = () => {
  const router = useRouter();
  const { bookId, unit } = router.query;
  const { progress, saveProgress, markWordAsLearned, resetProgress } = useVocabProgress(
    typeof bookId === "string" ? bookId : ""
  );
  
  const [words, setWords] = useState([]);
  const [currentPage, setCurrentPage] = useState(progress?.currentPage || 1);
  const [selectedUnit, setSelectedUnit] = useState<string | undefined>(
    typeof unit === "string" ? unit : progress?.unit
  );
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showDefinition, setShowDefinition] = useState(false);
  
  // 加载词书列表
  const [books, setBooks] = useState([]);
  useEffect(() => {
    fetch("/api/vocab/books")
      .then(res => res.json())
      .then(data => setBooks(data.books));
  }, []);
  
  // 加载单词
  useEffect(() => {
    if (!bookId) return;
    
    const loadWords = async () => {
      const url = `/api/vocab/book?book=${bookId}&page=${currentPage}&pageSize=20${
        selectedUnit ? `&unit=${selectedUnit}` : ""
      }`;
      
      const res = await fetch(url);
      const data = await res.json();
      
      setWords(data.entries);
      setTotal(data.total);
      setTotalPages(Math.ceil(data.total / 20));
    };
    
    loadWords();
  }, [bookId, currentPage, selectedUnit]);
  
  // 保存进度
  useEffect(() => {
    saveProgress({ currentPage, unit: selectedUnit });
  }, [currentPage, selectedUnit]);
  
  // 未选择词书时显示选择器
  if (!bookId) {
    return (
      <div className="min-h-screen bg-[#FFF9F5]/50 p-6">
        <VocabBookSelector
          books={books}
          onBookSelect={(id) => router.push(`/vocab/${id}/learn`)}
          onUnitSelect={(u) => {
            if (u) router.push(`/vocab/${bookId}/learn?unit=${u}`);
          }}
        />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-[#FFF9F5]/50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* 标题栏 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-warm-text">词汇学习</h1>
            {selectedUnit && (
              <p className="text-sm text-warm-text-sub/70 mt-1">
                当前：{selectedUnit}
                <button onClick={() => setSelectedUnit(undefined)} className="ml-2 text-[#E2A946]">
                  取消
                </button>
              </p>
            )}
          </div>
          <button onClick={() => router.push("/vocab")} className="text-sm border px-4 py-2 rounded-lg">
            换书
          </button>
        </div>
        
        {/* 单词列表 */}
        <div className="space-y-4">
          {words.map((word) => (
            <div
              key={word.id}
              className="group relative bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all cursor-pointer"
              onClick={() => {
                markWordAsLearned(word.id);
                setShowDefinition(true);
              }}
            >
              <div className="text-2xl font-bold text-warm-text mb-2">{word.term}</div>
              <div className="definition opacity-0 group-hover:opacity-100 transition-opacity">
                {word.definition}
              </div>
              {progress?.learnedWords.includes(word.id) && (
                <span className="absolute top-2 right-2 text-green-500">✓</span>
              )}
            </div>
          ))}
        </div>
        
        {/* 页码导航 */}
        <div className="flex justify-center my-6">
          <VocabPageNavigator
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => {
              setCurrentPage(page);
              saveProgress({ currentPage: page });
            }}
          />
        </div>
        
        {/* 进度提示 */}
        <div className="text-center text-sm text-warm-text-sub/70">
          已学习 {progress?.learnedWords.length || 0} / {total} 词
          <button onClick={() => resetProgress()} className="ml-4 text-red-500 hover:underline">
            重置
          </button>
        </div>
      </div>
    </div>
  );
};

export default LearnPage;
```

---

## ✅ 检查清单

- [ ] 导入新组件和 Hook
- [ ] 初始化 `useVocabProgress`
- [ ] 更新数据加载逻辑支持 Unit
- [ ] 替换翻页器为 `VocabPageNavigator`
- [ ] 添加词书选择界面
- [ ] 添加 Unit 切换功能
- [ ] 实现悬停显示中文
- [ ] 添加单词标记已学功能
- [ ] 添加进度提示

---

**下一步**: 复制上面的代码片段，根据实际项目结构调整后应用到 `learn.tsx` 文件中！
