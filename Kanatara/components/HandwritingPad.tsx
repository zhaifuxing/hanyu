import { useRef, useState, useEffect, useCallback } from 'react';
import styles from './HandwritingPad.module.css';
import { clamp } from '@/utils/helpers';

interface HandwritingPadProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * 手写板组件 - 用于韩语书写练习
 * 
 * @features
 * - 支持鼠标和触摸输入
 * - 可拖拽移动位置
 * - 支持清除和保存图片
 * 
 * @example
 * ```tsx
 * <HandwritingPad 
 *   visible={showPad} 
 *   onClose={() => setShowPad(false)} 
 * />
 * ```
 */
const HandwritingPad: React.FC<HandwritingPadProps> = ({ visible, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [position, setPosition] = useState({ x: 50, y: 100 });

  // 画布配置常量
  const CANVAS_CONFIG = {
    WIDTH: 300,
    HEIGHT: 200,
    LINE_WIDTH: 3,
    STROKE_COLOR: '#000',
    BACKGROUND_COLOR: '#fff',
  } as const;

  // 初始化 Canvas
  useEffect(() => {
    if (!visible || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      console.error('HandwritingPad: Failed to get canvas 2D context');
      return;
    }

    // 设置画布大小
    canvas.width = CANVAS_CONFIG.WIDTH;
    canvas.height = CANVAS_CONFIG.HEIGHT;
    
    // 配置绘图样式
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = CANVAS_CONFIG.STROKE_COLOR;
    ctx.lineWidth = CANVAS_CONFIG.LINE_WIDTH;
    ctx.fillStyle = CANVAS_CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctxRef.current = ctx;

    // 清理函数
    return () => {
      if (ctxRef.current) {
        ctxRef.current.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }, [visible]);

  // 获取画布坐标（考虑缩放）
  const getCanvasCoordinates = useCallback((
    e: React.MouseEvent | React.TouchEvent
  ): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    let clientX: number;
    let clientY: number;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  // 开始绘画
  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!ctxRef.current) {
      // Canvas 还未初始化，静默失败
      return;
    }

    const { x, y } = getCanvasCoordinates(e);
    ctxRef.current.beginPath();
    ctxRef.current.moveTo(x, y);
    setIsDrawing(true);
  }, [getCanvasCoordinates]);

  // 绘画中
  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !ctxRef.current) return;

    const { x, y } = getCanvasCoordinates(e);
    ctxRef.current.lineTo(x, y);
    ctxRef.current.stroke();
  }, [isDrawing, getCanvasCoordinates]);

  // 停止绘画
  const stopDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (ctxRef.current) {
      ctxRef.current.closePath();
    }
    setIsDrawing(false);
  }, []);

  // 清除画布
  const clearCanvas = useCallback(() => {
    if (!canvasRef.current || !ctxRef.current) return;
    
    const { width, height } = canvasRef.current;
    ctxRef.current.fillStyle = CANVAS_CONFIG.BACKGROUND_COLOR;
    ctxRef.current.fillRect(0, 0, width, height);
  }, []);

  // 保存图片
  const saveImage = useCallback(() => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    
    // 创建下载链接
    const link = document.createElement('a');
    link.download = `handwriting-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, []);

  // 处理拖拽移动
  const handleDragStart = useCallback((
    e: React.MouseEvent | React.TouchEvent,
    isTouch: boolean
  ) => {
    const startX = isTouch 
      ? (e as React.TouchEvent).touches[0].clientX 
      : (e as React.MouseEvent).clientX;
    const startY = isTouch 
      ? (e as React.TouchEvent).touches[0].clientY 
      : (e as React.MouseEvent).clientY;
    const startLeft = position.x;
    const startTop = position.y;

    const moveHandler = (ev: MouseEvent | TouchEvent) => {
      requestAnimationFrame(() => {
        const clientX = 'touches' in ev ? ev.touches[0].clientX : ev.clientX;
        const clientY = 'touches' in ev ? ev.touches[0].clientY : ev.clientY;
        
        const dx = clientX - startX;
        const dy = clientY - startY;
        
        setPosition({
          x: clamp(startLeft + dx, 0, window.innerWidth - 320),
          y: clamp(startTop + dy, 0, window.innerHeight - 240),
        });
      });
    };

    const upHandler = () => {
      document.removeEventListener(isTouch ? 'touchmove' : 'mousemove', moveHandler);
      document.removeEventListener(isTouch ? 'touchend' : 'mouseup', upHandler);
    };

    document.addEventListener(
      isTouch ? 'touchmove' : 'mousemove', 
      moveHandler, 
      { passive: false }
    );
    document.addEventListener(isTouch ? 'touchend' : 'mouseup', upHandler);
  }, [position]);

  if (!visible) return null;

  return (
    <div
      className={styles.container}
      style={{
        top: `${position.y}px`,
        left: `${position.x}px`,
      }}
      role="dialog"
      aria-label="手写板"
    >
      {/* 拖拽把手 */}
      <div
        className={styles.dragHandle}
        onMouseDown={(e) => handleDragStart(e, false)}
        onTouchStart={(e) => handleDragStart(e, true)}
        role="button"
        aria-label="拖拽移动手写板"
        tabIndex={0}
      >
        📝 手写板（拖拽移动）
      </div>

      <div className={styles.canvasContainer}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          onTouchCancel={stopDrawing}
          role="img"
          aria-label="手写画板，可以在此书写文字"
        />
        
        <div className={styles.buttonGroup}>
          <button 
            onClick={clearCanvas}
            className={styles.button}
            aria-label="清除画布"
            type="button"
          >
            清除
          </button>
          <button 
            onClick={saveImage}
            className={`${styles.button} ${styles.buttonPrimary}`}
            aria-label="保存图片"
            type="button"
          >
            保存
          </button>
          <button 
            onClick={onClose}
            className={styles.button}
            aria-label="关闭手写板"
            type="button"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

export default HandwritingPad;
