import React from 'react';

/**
 * The base set of visual kinds every ComponentPack must implement.
 * These correspond to the visual.kind values in the manifest schema.
 */
export type BaseVisualKind =
  | 'titleCard'
  | 'paperPage'
  | 'highlightedQuote'
  | 'equationCard'
  | 'assetImage'
  | 'pauseBeat'
  | 'manimClip';

/**
 * A ComponentPack provides the visual renderers for a style. Every pack must
 * implement all base kinds (enforced by the Record type). Extra kinds are
 * optional and style-specific (e.g. fireship's `codeSnippet`).
 *
 * Optional chrome components let styles override the composition's structural
 * elements (background, block transitions).
 */
export type ComponentPack = {
  id: string;
  /** One renderer per base visual kind. */
  components: Record<BaseVisualKind, React.ComponentType<any>>;
  /** Style-specific extra kinds (e.g. codeSnippet, statSlam). */
  extraKinds?: Record<string, React.ComponentType<any>>;
  /** Optional block-transition component (replaces default BlockFade). */
  BlockTransition?: React.ComponentType<{
    durationFrames: number;
    children: React.ReactNode;
  }>;
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const registry = new Map<string, ComponentPack>();

export function registerPack(pack: ComponentPack): void {
  registry.set(pack.id, pack);
}

export function getPack(id: string): ComponentPack {
  const pack = registry.get(id);
  if (!pack) {
    throw new Error(
      `ComponentPack "${id}" not registered. Available: ${[...registry.keys()].join(', ')}`,
    );
  }
  return pack;
}

export function hasPackRegistered(id: string): boolean {
  return registry.has(id);
}

export function registeredPackIds(): string[] {
  return [...registry.keys()];
}
