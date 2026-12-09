import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether an element is on screen, or close to it. In a frame the browser
 * measures against the top page's viewport, so an embed scrolled out of a
 * blog post counts as out of view.
 */
export const useInView = (
  ref: RefObject<Element | null>,
  rootMargin = '200px',
) => {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined')
      return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);
  return inView;
};
