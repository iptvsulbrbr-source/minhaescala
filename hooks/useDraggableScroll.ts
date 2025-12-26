import { useRef, useState, MouseEvent } from 'react';

export function useDraggableScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  const onMouseDown = (e: MouseEvent) => {
    if (!ref.current) return;
    setIsDragging(true);
    setStartY(e.pageY - ref.current.offsetTop);
    setScrollTop(ref.current.scrollTop);
    ref.current.style.cursor = 'grabbing';
    ref.current.style.userSelect = 'none';
  };

  const onMouseLeave = () => {
    if (!ref.current) return;
    setIsDragging(false);
    ref.current.style.cursor = 'default';
    ref.current.style.userSelect = 'auto';
  };

  const onMouseUp = () => {
    if (!ref.current) return;
    setIsDragging(false);
    ref.current.style.cursor = 'default';
    ref.current.style.userSelect = 'auto';
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!isDragging || !ref.current) return;
    e.preventDefault();
    const y = e.pageY - ref.current.offsetTop;
    const walk = (y - startY) * 1.5; // Scroll speed multiplier
    ref.current.scrollTop = scrollTop - walk;
  };

  return {
    ref,
    events: {
      onMouseDown,
      onMouseLeave,
      onMouseUp,
      onMouseMove,
    },
  };
}