import { create } from 'zustand';

export type StyleMeta = {
  id: string;
  name: string;
  description?: string;
  extends?: string;
  preview?: {
    tagline?: string;
    colors?: string[];
    sampleBeat?: string;
  };
};

type StyleStore = {
  /** All registered styles (fetched from /api/styles). */
  styles: StyleMeta[];
  /** Whether styles have been loaded at least once. */
  loaded: boolean;
  /** Loading state. */
  fetching: boolean;
  /** Active style for the current video (read from config.yaml). */
  currentStyleId: string;
  /** Style selected in picker but not yet applied. */
  pendingStyleId: string | null;

  fetchStyles: () => Promise<void>;
  setCurrentStyleId: (id: string) => void;
  setPendingStyleId: (id: string | null) => void;
};

export const useStyleStore = create<StyleStore>((set, get) => ({
  styles: [],
  loaded: false,
  fetching: false,
  currentStyleId: '3b1b',
  pendingStyleId: null,

  fetchStyles: async () => {
    if (get().fetching) return;
    set({ fetching: true });
    try {
      const res = await fetch('/api/styles');
      if (res.ok) {
        const styles = (await res.json()) as StyleMeta[];
        set({ styles, loaded: true });
      }
    } catch {
      // silent — styles are optional UI enhancement
    } finally {
      set({ fetching: false });
    }
  },

  setCurrentStyleId: (id) => set({ currentStyleId: id }),
  setPendingStyleId: (id) => set({ pendingStyleId: id }),
}));
