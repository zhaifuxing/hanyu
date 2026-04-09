import { useState, useEffect } from "react";

export interface VocabProgress {
  bookId: string;
  unit?: string;
  currentPage: number;
  learnedWords: string[];
  lastLearnedAt: string;
}

const STORAGE_KEY = "kanatara_vocab_progress";

export const useVocabProgress = (bookId: string) => {
  const [progress, setProgress] = useState<VocabProgress | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 加载进度
  useEffect(() => {
    if (!bookId) {
      setIsLoading(false);
      return;
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const allProgress = JSON.parse(saved) as Record<string, VocabProgress>;
        const bookProgress = allProgress[bookId];
        if (bookProgress) {
          setProgress(bookProgress);
        }
      }
    } catch (error) {
      console.error("Failed to load vocab progress:", error);
    } finally {
      setIsLoading(false);
    }
  }, [bookId]);

  // 保存进度
  const saveProgress = (newProgress: Partial<VocabProgress>) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const allProgress = saved ? JSON.parse(saved) : {};
      
      const updated: VocabProgress = {
        bookId,
        currentPage: 1,
        learnedWords: [],
        lastLearnedAt: new Date().toISOString(),
        ...allProgress[bookId],
        ...newProgress,
      };
      
      allProgress[bookId] = updated;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allProgress));
      setProgress(updated);
    } catch (error) {
      console.error("Failed to save vocab progress:", error);
    }
  };

  // 标记单词为已学
  const markWordAsLearned = (wordId: string) => {
    if (!progress) return;
    
    const updatedLearned = [...progress.learnedWords, wordId];
    saveProgress({ 
      learnedWords: updatedLearned,
      lastLearnedAt: new Date().toISOString(),
    });
  };

  // 重置进度
  const resetProgress = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const allProgress = JSON.parse(saved) as Record<string, VocabProgress>;
        delete allProgress[bookId];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allProgress));
        setProgress(null);
      }
    } catch (error) {
      console.error("Failed to reset progress:", error);
    }
  };

  // 页面卸载时自动保存
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (progress) {
        saveProgress({ lastLearnedAt: new Date().toISOString() });
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [progress]);

  return {
    progress,
    isLoading,
    saveProgress,
    markWordAsLearned,
    resetProgress,
  };
};

export default useVocabProgress;
