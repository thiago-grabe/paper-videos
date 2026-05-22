/**
 * Pack registry — imports all available ComponentPacks so they self-register.
 *
 * Any file that needs getPack() should import this module first to ensure
 * packs are registered. PaperExplainerCore does this at the top.
 */

// Each pack's index.ts calls registerPack() on import.
import './3b1b/index.js';

// Future packs:
// import './fireship/index.js';
