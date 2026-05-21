import React from 'react';
import { StyleCard } from './StyleCard';
import type { StyleMeta } from '../stores/styleStore';

export const StylePicker: React.FC<{
  styles: StyleMeta[];
  selected: string;
  onSelect: (id: string) => void;
}> = ({ styles, selected, onSelect }) => {
  return (
    <div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          color: 'var(--text-mute)',
          marginBottom: 10,
        }}
      >
        Style
      </div>
      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        {styles.map((s) => (
          <StyleCard
            key={s.id}
            style={s}
            isSelected={selected === s.id}
            onClick={() => onSelect(s.id)}
          />
        ))}
      </div>
    </div>
  );
};
