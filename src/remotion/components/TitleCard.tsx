import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, spring, useVideoConfig } from 'remotion';
import { useTheme } from '../theme';

export const TitleCard: React.FC<{ text: string; subtitle?: string }> = ({ text, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, typography, spacing, motion } = useTheme();

  const opacity = interpolate(frame, [0, motion.titleFadeFrames], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const scale = spring({
    frame,
    fps,
    config: {
      damping: motion.springDamping,
      stiffness: motion.springStiffness,
      mass: motion.springMass,
    },
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
        gap: spacing.sectionGap,
        textAlign: 'center',
        padding: spacing.containerPadding,
        opacity,
      }}
    >
      <div
        style={{
          color: colors.textPrimary,
          fontFamily: typography.fontFamily,
          fontWeight: typography.titleWeight,
          fontSize: typography.titleSize,
          letterSpacing: -1,
          transform: `scale(${0.92 + scale * 0.08})`,
        }}
      >
        {text}
      </div>
      {subtitle && (
        <div
          style={{
            color: colors.textMuted,
            fontFamily: typography.fontFamily,
            fontWeight: 400,
            fontSize: typography.subtitleSize,
          }}
        >
          {subtitle}
        </div>
      )}
    </AbsoluteFill>
  );
};
