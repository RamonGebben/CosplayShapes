import { useEffect } from 'react';
import { postToHost } from '../useHost';

const SETTLE_MS = 150;

/**
 * Tells the host when the embed's content height changes, for hosts that
 * size the frame to fit. Debounced, and only when the height really moved.
 */
export const useResizeReport = () => {
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const root = document.documentElement;
    let sent = 0;
    let timer: number | undefined;
    const report = () => {
      const height = Math.ceil(root.scrollHeight);
      if (height === sent) return;
      sent = height;
      postToHost({ type: 'resize', height });
    };
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(report, SETTLE_MS);
    });
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);
};
