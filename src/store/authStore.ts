import { create } from 'zustand';
import { Session } from '@supabase/supabase-js';

interface AuthState {
  session: Session | null;
  setSession: (session: Session | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  requirePasswordSetup: boolean;
  setRequirePasswordSetup: (require: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  setSession: (session) => set({ session }),
  isLoading: true,
  setIsLoading: (isLoading) => set({ isLoading }),
  requirePasswordSetup: false,
  setRequirePasswordSetup: (requirePasswordSetup) => set({ requirePasswordSetup }),
}));
