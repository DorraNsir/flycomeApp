import { type ReactNode, useEffect, useState } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

interface BlinkProps {
  active: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Makes its content blink to call for attention. */
export function Blink({ active, style, children }: BlinkProps) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!active) return;
    const fade = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: 600, useNativeDriver: true });
    const animation = Animated.loop(Animated.sequence([fade(0.25), fade(1)]));
    animation.start();
    return () => {
      animation.stop();
      opacity.setValue(1);
    };
  }, [active, opacity]);

  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}
