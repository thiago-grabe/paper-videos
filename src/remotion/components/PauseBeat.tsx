import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useTheme } from '../theme';

/**
 * Silent breath beat. Renders a clean dark frame for the duration.
 * Comprehension lives in these gaps — the brain integrates the previous beat.
 */
export const PauseBeat: React.FC = () => {
  const { colors } = useTheme();
  return <AbsoluteFill style={{ backgroundColor: colors.background }} />;
};
