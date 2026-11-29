import { createContext, useContext } from 'react';

export interface DesktopPushState {
  enabled: boolean;
  pending: boolean;
  unavailable: boolean;
  hint: string;
  toggle: () => void;
}

export const DesktopPushContext = createContext<DesktopPushState | null>(null);
export const useDesktopPush = () => useContext(DesktopPushContext);
