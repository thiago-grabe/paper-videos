/**
 * 3Blue1Brown component pack.
 *
 * Re-exports the existing components from src/remotion/components/ as the
 * canonical 3b1b pack. Components are NOT moved — they stay in their original
 * location so imports across the codebase don't break. This file just
 * registers them as a named pack for the ComponentPack system.
 */
import type { ComponentPack } from '../../component-pack.js';
import { registerPack } from '../../component-pack.js';
import { TitleCard } from '../../components/TitleCard.js';
import { PaperPage } from '../../components/PaperPage.js';
import { HighlightedQuote } from '../../components/HighlightedQuote.js';
import { EquationCard } from '../../components/EquationCard.js';
import { AssetImage } from '../../components/AssetImage.js';
import { PauseBeat } from '../../components/PauseBeat.js';
import { ManimClip } from '../../components/ManimClip.js';

export const pack3b1b: ComponentPack = {
  id: '3b1b',
  components: {
    titleCard: TitleCard,
    paperPage: PaperPage,
    highlightedQuote: HighlightedQuote,
    equationCard: EquationCard,
    assetImage: AssetImage,
    pauseBeat: PauseBeat,
    manimClip: ManimClip,
  },
};

registerPack(pack3b1b);
