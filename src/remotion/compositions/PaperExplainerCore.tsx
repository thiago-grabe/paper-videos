import React from 'react';
import { AbsoluteFill, Img, Sequence, useCurrentFrame, interpolate } from 'remotion';
import { type Theme, DEFAULT_THEME, ThemeProvider, useTheme } from '../theme';
import { getPack, type ComponentPack } from '../component-pack';
import '../packs/registry'; // ensure all packs are registered

import { Narration } from '../components/Narration';
import { CaptionBar } from '../components/CaptionBar';

type BBox = { x: number; y: number; w: number; h: number };

type Visual =
  | { kind: 'titleCard'; text: string; subtitle?: string }
  | {
      kind: 'paperPage';
      pageIdx: number;
      focus: 'top' | 'center' | 'bottom' | 'all';
      quote?: string;
      highlightBBox?: BBox;
      zoom?: boolean;
    }
  | { kind: 'highlightedQuote'; pageIdx: number; text: string; bbox?: BBox }
  | { kind: 'equationCard'; equationId: string; reveal: 'stepwise' | 'all' }
  | { kind: 'equationStep'; equationId: string; step: number }
  | { kind: 'image'; assetId: string }
  | { kind: 'diagram'; assetId: string }
  | { kind: 'manimClip'; sceneFile: string; mp4: string; clipDurationFrames?: number }
  | { kind: 'pause' };

export type VoiceBeat = {
  id: string;
  startFrame: number;
  durationFrames: number;
  audioFile: string | null;
  timestampsFile: string | null;
  text?: string;
};

export type VisualBlock = {
  id: string;
  startFrame: number;
  durationFrames: number;
  description: string;
  visual: Visual;
};

export type ManifestForCore = {
  slug: string;
  paperTitle: string;
  fps: number;
  resolution: { width: number; height: number };
  schemaVersion?: 2;
  voice: VoiceBeat[];
  visualBlocks: VisualBlock[];
  captions?: boolean;
};

export type Equations = Array<{
  id: string;
  latex: string;
  display: 'inline' | 'block';
  context: string;
}>;

export type AssetsIndex = Record<string, { kind: 'image' | 'diagram'; file: string }>;
export type ManimDurations = Record<string, number>;
export type ManimLastFrames = Record<string, string>;

export type PaperExplainerCoreProps = {
  manifest: ManifestForCore;
  equations: Equations;
  assets: AssetsIndex;
  manimDurations: ManimDurations;
  manimLastFrames: ManimLastFrames;
  /**
   * URL prefix for every asset reference. Empty string ("") for offline
   * Remotion render (staticFile resolves at the bundle root). For the editor's
   * @remotion/player this is "/static/<slug>/" and the editor server serves
   * `videos/<slug>/public/` at that path.
   */
  assetBaseUrl: string;
  /**
   * Optional cache-bust suffix appended as `?v=<key>` to every resolved
   * asset URL. The editor bumps this on every preview:reload so a regenerated
   * image / mp4 / page-PNG defeats the browser cache without needing a new
   * filename. Offline renders pass nothing here (`undefined`) — staticFile
   * resolves the bundled hash already.
   */
  cacheBustKey?: string | number;
  /** Optional theme override. When omitted, DEFAULT_THEME (current 3b1b values) is used. */
  theme?: Theme;
  /** ComponentPack id. When omitted, defaults to '3b1b'. */
  packId?: string;
};

/**
 * Pure composition. All asset URLs are constructed from `assetBaseUrl + path`,
 * eliminating the dependency on Remotion's `staticFile()` global resolver.
 * That lets the editor's `@remotion/player` mount this component directly with
 * pre-fetched JSON in `inputProps` — no `window.remotion_staticBase`
 * side-channel, no silent black-frame failures.
 *
 * Offline render uses the thin wrapper `PaperExplainer.tsx`, which fetches the
 * JSONs via `staticFile()` and forwards them here with `assetBaseUrl=""`.
 */
export const PaperExplainerCore: React.FC<PaperExplainerCoreProps> = ({
  manifest,
  equations,
  assets,
  manimDurations,
  manimLastFrames,
  assetBaseUrl,
  cacheBustKey,
  theme: themeProp,
  packId,
}) => {
  const theme = themeProp ?? DEFAULT_THEME;
  const pack = React.useMemo(() => getPack(packId ?? '3b1b'), [packId]);
  const eqMap = React.useMemo(() => new Map(equations.map((e) => [e.id, e])), [equations]);
  const resolve = React.useCallback(
    (rel: string) => {
      const url = `${assetBaseUrl}${rel}`;
      // Append `?v=<cacheBustKey>` so a regenerated asset (same filename,
      // new bytes) defeats the browser cache. Skip when no key is set
      // (offline render uses Remotion's content-hashed URLs already).
      if (cacheBustKey === undefined || cacheBustKey === '') return url;
      return url.includes('?') ? `${url}&v=${cacheBustKey}` : `${url}?v=${cacheBustKey}`;
    },
    [assetBaseUrl, cacheBustKey],
  );

  return (
    <ThemeProvider value={theme}>
      <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
        {/* Visual layer */}
        {manifest.visualBlocks.map((block) => {
          const Transition = pack.BlockTransition ?? BlockFade;
          return (
            <Sequence
              key={block.id}
              from={block.startFrame}
              durationInFrames={block.durationFrames}
              name={block.id}
            >
              <Transition durationFrames={block.durationFrames}>
                <VisualForBlock
                  block={block}
                  eqMap={eqMap}
                  assets={assets}
                  manimDurations={manimDurations}
                  manimLastFrames={manimLastFrames}
                  resolve={resolve}
                  pack={pack}
                />
              </Transition>
            </Sequence>
          );
        })}
        {/* Voice + caption layer. Captions are opt-in per video — see the
            `captions` flag on the manifest, set at /paper-video new time. */}
        {manifest.voice.map((beat) => (
          <Sequence
            key={beat.id}
            from={beat.startFrame}
            durationInFrames={beat.durationFrames}
            name={beat.id}
            layout="none"
          >
            {beat.audioFile && <Narration audioSrc={resolve(beat.audioFile)} />}
            {manifest.captions && beat.timestampsFile && (
              <CaptionBar timestampsSrc={resolve(beat.timestampsFile)} />
            )}
          </Sequence>
        ))}
      </AbsoluteFill>
    </ThemeProvider>
  );
};

const VisualForBlock: React.FC<{
  block: VisualBlock;
  eqMap: Map<string, Equations[number]>;
  assets: AssetsIndex;
  manimDurations: ManimDurations;
  manimLastFrames: ManimLastFrames;
  resolve: (rel: string) => string;
  pack: ComponentPack;
}> = ({ block, eqMap, assets, manimDurations, manimLastFrames, resolve, pack }) => {
  // Manim blocks: play mp4 once, then hold its last frame for the rest of the
  // block. No looping — the visual stays still while the voice continues.
  if (block.visual.kind === 'manimClip') {
    const ManimClipComp = pack.components.manimClip;
    const mp4 = block.visual.mp4;
    const blockFrames = block.durationFrames;
    const mp4Frames = manimDurations[mp4] ?? blockFrames;
    const playFrames = Math.min(mp4Frames, blockFrames);
    const holdFrames = Math.max(0, blockFrames - mp4Frames);
    const lastFrameSrc = manimLastFrames[mp4];

    return (
      <>
        <Sequence from={0} durationInFrames={playFrames} layout="none">
          <ManimClipComp src={resolve(mp4)} />
        </Sequence>
        {holdFrames > 0 && lastFrameSrc && (
          <Sequence from={playFrames} durationInFrames={holdFrames} layout="none">
            <ManimHoldFrame>
              <Img
                src={resolve(lastFrameSrc)}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </ManimHoldFrame>
          </Sequence>
        )}
      </>
    );
  }

  const v = block.visual;
  const props = mapVisualToProps(v, block, eqMap, assets, resolve);
  if (!props) return null;

  // Look up the component: base kinds from the pack, extra kinds from pack.extraKinds
  const Component =
    pack.components[v.kind as keyof typeof pack.components] ??
    pack.extraKinds?.[v.kind] ??
    null;
  if (!Component) return null;

  return <Component {...props} />;
};

/** Map a Visual union to the component-agnostic props object for its kind. */
function mapVisualToProps(
  v: Visual,
  block: VisualBlock,
  eqMap: Map<string, Equations[number]>,
  assets: AssetsIndex,
  resolve: (rel: string) => string,
): Record<string, unknown> | null {
  switch (v.kind) {
    case 'titleCard':
      return { text: v.text, subtitle: v.subtitle };
    case 'paperPage':
      return {
        src: resolve(`pages/page-${String(v.pageIdx + 1).padStart(3, '0')}.png`),
        focus: v.focus,
        durationFrames: block.durationFrames,
        highlightBBox: v.highlightBBox,
        zoom: v.zoom,
      };
    case 'highlightedQuote':
      return {
        pageSrc: resolve(`pages/page-${String(v.pageIdx + 1).padStart(3, '0')}.png`),
        quote: v.text,
        bbox: v.bbox,
      };
    case 'equationCard': {
      const eq = eqMap.get(v.equationId);
      if (!eq) return { text: `(missing equation: ${v.equationId})` }; // fallback to titleCard shape
      return { latex: eq.latex, reveal: v.reveal, durationFrames: block.durationFrames };
    }
    case 'equationStep': {
      const eq = eqMap.get(v.equationId);
      if (!eq) return { text: `(missing equation: ${v.equationId})` };
      return { latex: eq.latex, reveal: 'stepwise', durationFrames: block.durationFrames };
    }
    case 'image':
    case 'diagram': {
      const asset = assets[v.assetId];
      if (!asset) return { text: `(missing asset: ${v.assetId})` };
      return { src: resolve(asset.file), durationFrames: block.durationFrames };
    }
    case 'pause':
      return {};
    default:
      return null;
  }
}

// Soft fade at every visual block's edges. Block content emerges from the
// background over blockFadeInFrames, sits at full opacity, then dissolves back
// over blockFadeOutFrames. The opaque background AbsoluteFill underneath every
// block guarantees the "blink" between blocks reads as erasing/rewriting on a
// single canvas, not cutting to a new scene.
const BlockFade: React.FC<{
  durationFrames: number;
  children: React.ReactNode;
}> = ({ durationFrames, children }) => {
  const frame = useCurrentFrame();
  const { motion } = useTheme();
  const fadeIn = Math.min(motion.blockFadeInFrames, Math.floor(durationFrames / 4));
  const fadeOut = Math.min(motion.blockFadeOutFrames, Math.floor(durationFrames / 4));
  const fadeOutStart = Math.max(durationFrames - fadeOut, fadeIn);
  const opacity = interpolate(frame, [0, fadeIn, fadeOutStart, durationFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

/** Background fill for the held last frame of a Manim clip. Reads the theme
 *  background color so it matches the composition's AbsoluteFill. */
const ManimHoldFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors } = useTheme();
  return <AbsoluteFill style={{ backgroundColor: colors.background }}>{children}</AbsoluteFill>;
};
