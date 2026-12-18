// Motion that follows the phone's setting for less of it.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether the phone asks for less motion (Reduce motion, Remove animations, or the browser's
 * prefers-reduced-motion), kept up to date: null until it has answered, so an animation can wait for
 * the answer. Used by the box for Metz AI's ring and New meeting's filling-in.
 */
export function useLessMotion(): boolean | null {
  const [less, setLess] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => {
        if (live) setLess(on);
      },
      () => {
        if (live) setLess(false);
      },
    );
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setLess);
    return () => {
      live = false;
      listener.remove();
    };
  }, []);
  return less;
}
