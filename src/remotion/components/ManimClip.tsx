import React from 'react';
import { AbsoluteFill, OffthreadVideo } from 'remotion';
import { useTheme } from '../theme';

/**
 * Plays a Manim-rendered mp4. Uses OffthreadVideo (Rust-decoded) for stable
 * deterministic frame extraction during render.
 */
export const ManimClip: React.FC<{ src: string }> = ({ src }) => {
  const { colors } = useTheme();
  return (
    <AbsoluteFill style={{ backgroundColor: colors.background }}>
      <OffthreadVideo
        src={src}
        muted
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
    </AbsoluteFill>
  );
};
