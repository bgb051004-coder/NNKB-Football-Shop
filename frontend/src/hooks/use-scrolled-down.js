import { useEffect, useState } from 'react';

/** true khi người dùng đang kéo xuống và đã qua `start` px; kéo lên thì về false. Bỏ qua rung nhẹ dưới 8px. */
export function useScrolledDown(start = 80) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    function handleScroll() {
      const y = Math.max(0, window.scrollY);
      if (y <= start) { last = y; setDown(false); return; }
      if (Math.abs(y - last) < 8) return;
      setDown(y > last);
      last = y;
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [start]);
  return down;
}
