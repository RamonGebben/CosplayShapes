import { useEffect, useState } from 'react';

/**
 * Whether an element is on screen, or close to it. In a frame the browser
 * measures against the top page's viewport, so an embed scrolled out of a
 * blog post counts as out of view.
 *
 * Returns a callback ref, so an element that mounts later (the model pane
 * once unreadable settings are replaced) is watched from when it appears.
 */
export const useInView = (rootMargin = '200px') => {
  const [element, setElement] = useState<Element | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined')
      return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, rootMargin]);
  return [setElement, inView] as const;
};
