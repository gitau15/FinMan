import { create } from 'zustand';

export type Screen =
  | 'dashboard'
  | 'checkin'
  | 'goals'
  | 'checkpoints'
  | 'cargate'
  | 'business'
  | 'simulator'
  | 'settings';

interface NavState {
  screen: Screen;
  go: (screen: Screen) => void;
}

export const useNav = create<NavState>((set) => ({
  screen: 'dashboard',
  go: (screen) => {
    set({ screen });
    // Scroll the new screen to the top on navigation.
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  },
}));
