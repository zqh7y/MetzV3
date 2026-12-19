// Motion that follows the phone's setting for less of it.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

let lastAnswer: boolean | null = null;

/**
 * Whether the phone asks for less motion (Reduce motion, Remove animations, or the browser's
 * prefers-reduced-motion), kept up to date: null until it has answered, so an animation can wait for
 * the answer. Used by the box for Metz AI's ring and New meeting's filling-in.
 */
export function useLessMotion(): boolean | null {
  // The last answer, so a screen that appears later knows at once (an entrance waits for it).
  const [less, setLess] = useState<boolean | null>(() => lastAnswer);
  useEffect(() => {
    let live = true;
    const answer = (on: boolean) => {
      lastAnswer = on;
      if (live) setLess(on);
    };
    AccessibilityInfo.isReduceMotionEnabled().then(answer, () => answer(false));
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', answer);
    return () => {
      live = false;
      listener.remove();
    };
  }, []);
  return less;
}

/**
 * A value that runs once, when its screen appears, from 0 to `end` (milliseconds, at an even pace), for
 * the screens' entrances (`Screen`'s `enter` and `rise`): it waits for the phone's answer about less
 * motion, then runs, or jumps straight to `end` when the phone asks for less. Off: at `end` from the
 * start.
 */
export function useEntrance(on: boolean, end: number): Animated.Value {
  const less = useLessMotion();
  const [value] = useState(() => new Animated.Value(on && less !== true ? 0 : end));
  useEffect(() => {
    if (!on || less === null) return;
    if (less) {
      value.setValue(end);
      return;
    }
    const run = Animated.timing(value, {
      toValue: end,
      duration: end,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [on, less, end, value]);
  return value;
}
