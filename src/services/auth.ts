import { supabase } from './supabase';

export interface AuthResponse {
  error: Error | null;
  data: any;
}

export const AuthService = {
  async signInWithPassword(email: string, password: string): Promise<AuthResponse> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  async sendOtp(email: string): Promise<AuthResponse> {
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      },
    });
    return { data, error };
  },

  async verifyOtp(email: string, token: string): Promise<AuthResponse> {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });
    return { data, error };
  },

  async signOut(): Promise<AuthResponse> {
    const { error } = await supabase.auth.signOut();
    return { data: null, error };
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    return { data, error };
  }
};
