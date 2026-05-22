import React from 'react';
import { useStyleStore, type StyleMeta } from '../stores/styleStore';

/**
 * Slide-out style library panel. Accessible from the Gallery page header.
 * Shows all registered styles with preview, fork, and use-for-new actions.
 */
export const StyleGallery: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { styles, loaded, fetchStyles } = useStyleStore();

  React.useEffect(() => {
    if (open && !loaded) fetchStyles();
  }, [open, loaded, fetchStyles]);

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.3)',
            zIndex: 99,
          }}
        />
      )}
      {/* Panel */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(420px, 85vw)',
          background: 'var(--bg-elev)',
          borderLeft: '1px solid var(--border)',
          zIndex: 100,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.25s ease-out',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 14 }}>Style Library</span>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-mute)',
              cursor: 'pointer',
              fontSize: 16,
              fontFamily: 'inherit',
              padding: '2px 6px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Style list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
          {styles.map((s) => (
            <StyleGalleryCard key={s.id} style={s} />
          ))}
        </div>
      </div>
    </>
  );
};

const StyleGalleryCard: React.FC<{ style: StyleMeta }> = ({ style }) => {
  const [hover, setHover] = React.useState(false);
  const colors = style.preview?.colors ?? ['#0e1117', '#ffd866', '#58a6ff'];

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        border: `1px solid ${hover ? 'rgba(255, 216, 102, 0.4)' : 'var(--border)'}`,
        borderRadius: 8,
        padding: 14,
        marginBottom: 10,
        transition: 'border-color 0.15s',
        background: hover ? 'var(--bg-elev-2)' : 'transparent',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{style.name}</span>
        <span style={{ display: 'flex', gap: 3 }}>
          {colors.map((c, i) => (
            <span
              key={i}
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: c,
                border: '1px solid rgba(255,255,255,0.12)',
              }}
            />
          ))}
        </span>
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-mute)', lineHeight: 1.4, marginBottom: 8 }}>
        {style.preview?.tagline ?? style.description ?? ''}
      </div>
      {style.preview?.sampleBeat && (
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-mute)',
            fontStyle: 'italic',
            lineHeight: 1.35,
            marginBottom: 8,
            padding: '6px 8px',
            background: 'var(--bg)',
            borderRadius: 4,
          }}
        >
          "{style.preview.sampleBeat}"
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <GalleryButton label="Fork" onClick={() => console.log(`[StyleGallery] Fork ${style.id}`)} />
        <GalleryButton
          label="Use for new"
          onClick={() => console.log(`[StyleGallery] Use ${style.id} for new video`)}
        />
      </div>
    </div>
  );
};

const GalleryButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        padding: '4px 10px',
        border: '1px solid var(--border)',
        borderRadius: 6,
        background: hover ? 'var(--bg-elev-2)' : 'transparent',
        color: 'var(--text-mute)',
        fontSize: 11,
        fontFamily: 'inherit',
        cursor: 'pointer',
        transition: 'background 0.12s, border-color 0.12s',
        borderColor: hover ? 'rgba(255, 216, 102, 0.4)' : 'var(--border)',
      }}
    >
      {label}
    </button>
  );
};
