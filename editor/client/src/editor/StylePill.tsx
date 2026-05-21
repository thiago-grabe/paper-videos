import React from 'react';
import { useStyleStore, type StyleMeta } from '../stores/styleStore';

/**
 * Compact style indicator in the editor header. Shows the current style name
 * + color dots. Clicking opens a popover with available styles for re-skin.
 */
export const StylePill: React.FC<{
  slug: string;
}> = ({ slug }) => {
  const { styles, loaded, fetchStyles, currentStyleId } = useStyleStore();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!loaded) fetchStyles();
  }, [loaded, fetchStyles]);

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const current = styles.find((s) => s.id === currentStyleId);
  const colors = current?.preview?.colors ?? ['#0e1117', '#ffd866', '#58a6ff'];

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          border: '1px solid var(--border)',
          borderRadius: 6,
          background: 'transparent',
          color: 'var(--text)',
          fontSize: 12,
          fontFamily: 'inherit',
          cursor: 'pointer',
          transition: 'border-color 0.15s',
        }}
      >
        <span style={{ display: 'flex', gap: 2 }}>
          {colors.map((c, i) => (
            <span
              key={i}
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: c,
              }}
            />
          ))}
        </span>
        <span>{current?.name ?? currentStyleId}</span>
        <span style={{ fontSize: 10, color: 'var(--text-mute)' }}>▾</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: 4,
            minWidth: 260,
            background: 'var(--bg-elev)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: 8,
            zIndex: 100,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: 'var(--text-mute)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              padding: '4px 8px',
              fontWeight: 600,
            }}
          >
            Current: {current?.name ?? currentStyleId}
          </div>
          <div
            style={{
              height: 1,
              background: 'var(--border)',
              margin: '6px 0',
            }}
          />
          {styles.map((s) => (
            <StyleRow
              key={s.id}
              style={s}
              isCurrent={s.id === currentStyleId}
              onClick={() => {
                setOpen(false);
                // For now, just log — re-skin/re-cut flow will be wired later
                if (s.id !== currentStyleId) {
                  console.log(`[StylePill] Would switch ${slug} from ${currentStyleId} to ${s.id}`);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const StyleRow: React.FC<{
  style: StyleMeta;
  isCurrent: boolean;
  onClick: () => void;
}> = ({ style, isCurrent, onClick }) => {
  const [hover, setHover] = React.useState(false);
  const colors = style.preview?.colors ?? ['#0e1117', '#ffd866', '#58a6ff'];

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        padding: '8px 10px',
        border: 'none',
        borderRadius: 6,
        background: hover ? 'var(--bg-elev-2)' : 'transparent',
        color: 'var(--text)',
        fontSize: 13,
        fontFamily: 'inherit',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background 0.12s',
      }}
    >
      <span style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
        {colors.map((c, i) => (
          <span
            key={i}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: c,
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          />
        ))}
      </span>
      <span style={{ flex: 1 }}>
        <span style={{ fontWeight: 500 }}>{style.name}</span>
        {style.preview?.tagline && (
          <span
            style={{
              display: 'block',
              fontSize: 11,
              color: 'var(--text-mute)',
              marginTop: 1,
            }}
          >
            {style.preview.tagline}
          </span>
        )}
      </span>
      {isCurrent && (
        <span
          style={{
            fontSize: 10,
            color: 'var(--accent)',
            fontWeight: 600,
          }}
        >
          current
        </span>
      )}
    </button>
  );
};
