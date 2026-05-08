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

  async updatePassword(password: string): Promise<AuthResponse> {
    const { data, error } = await supabase.auth.updateUser({ password });
    return { data, error };
  },

  async signInOrCreateAdminForTesting(): Promise<AuthResponse> {
    const adminEmail = 'admin@admin.com';
    const adminPassword = 'admin';

    const signInResult = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });

    if (!signInResult.error) return { data: signInResult.data, error: null };

    const signUpResult = await supabase.auth.signUp({
      email: adminEmail,
      password: adminPassword,
    });

    if (signUpResult.error) return { data: null, error: signUpResult.error };

    if (signUpResult.data.session) return { data: signUpResult.data, error: null };

    const retrySignIn = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });

    return { data: retrySignIn.data, error: retrySignIn.error };
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    return { data, error };
  }
};
