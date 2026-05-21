import React from 'react';
import type { StyleMeta } from '../stores/styleStore';

export const StyleCard: React.FC<{
  style: StyleMeta;
  isSelected: boolean;
  onClick: () => void;
}> = ({ style, isSelected, onClick }) => {
  const [hover, setHover] = React.useState(false);
  const colors = style.preview?.colors ?? ['#0e1117', '#ffd866', '#58a6ff'];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 180,
        border: `1px solid ${isSelected ? 'var(--accent)' : hover ? 'rgba(255, 216, 102, 0.4)' : 'var(--border)'}`,
        borderRadius: 10,
        overflow: 'hidden',
        cursor: 'pointer',
        background: 'var(--bg-elev)',
        transition: 'border-color 0.15s, transform 0.15s',
        transform: hover ? 'translateY(-2px)' : 'none',
      }}
    >
      {/* Mini preview — gradient from style colors */}
      <div
        style={{
          height: 90,
          background: `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <div
          style={{
            color: '#fff',
            fontFamily: 'inherit',
            fontSize: 11,
            fontWeight: 600,
            textShadow: '0 1px 4px rgba(0,0,0,0.5)',
            letterSpacing: 0.3,
          }}
        >
          {style.name}
        </div>
      </div>

      {/* Info */}
      <div style={{ padding: '10px 12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginBottom: 4,
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)' }}>{style.name}</span>
          {/* Color swatches */}
          <span style={{ display: 'flex', gap: 3 }}>
            {colors.map((c, i) => (
              <span
                key={i}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: c,
                  border: '1px solid rgba(255,255,255,0.15)',
                }}
              />
            ))}
          </span>
        </div>
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-mute)',
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {style.preview?.tagline ?? style.description ?? ''}
        </div>
        {/* Selection indicator */}
        <div
          style={{
            marginTop: 6,
            fontSize: 11,
            fontWeight: 600,
            color: isSelected ? 'var(--accent)' : 'transparent',
          }}
        >
          {isSelected ? 'Selected' : '\u00A0'}
        </div>
      </div>
    </div>
  );
};
