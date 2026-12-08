import { createContext, useContext } from 'react';
import type { CompletionResult } from './game/types';

export type Route =
  | { name: 'home' }
  | { name: 'duties'; honey?: boolean }
  | { name: 'dutyForm'; id?: string; honey?: boolean; jobId?: string; focus?: 'schedule' }
  | { name: 'jobForm'; id?: string }
  | { name: 'hero' }
  | { name: 'job'; id: string }
  | { name: 'crates' }
  | { name: 'inventory'; tab?: string }
  | { name: 'journal' }
  | { name: 'settings' }
  | { name: 'partner' }
  | { name: 'boons' }
  | { name: 'adventure' }
  | { name: 'workbench' }
  | { name: 'bazaar'; tab?: string };

export interface Nav {
  route: Route;
  push: (r: Route) => void;
  back: () => void;
  reset: (r: Route) => void;
  showReward: (r: CompletionResult) => void;
  openCrate: (crateId: string) => void;
  /** From the reward overlay straight into a crate, reusing the overlay's history entry. */
  swapToCrate: (crateId: string) => void;
}

/** A screen can claim the Back button (e.g. to confirm leaving a battle). Return true if handled. */
let backGuard: (() => boolean) | null = null;
export const setBackGuard = (fn: (() => boolean) | null) => { backGuard = fn; };
export const runBackGuard = () => (backGuard ? backGuard() : false);

export const NavCtx = createContext<Nav>(null as unknown as Nav);
export const useNav = () => useContext(NavCtx);
