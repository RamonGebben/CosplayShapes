import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether the element has scrolled into view or past it. Turns back off when
 * the reader scrolls up above it again.
 */
export const useReached = (ref: RefObject<Element | null>) => {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) =>
      setReached(entry.isIntersecting || entry.boundingClientRect.top < 0),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return reached;
};
