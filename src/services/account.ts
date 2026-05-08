import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';

export const AccountService = {
  async getStats() {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');
      const userId = session.user.id;

      const [{ count: warrantiesCount, error: warrantiesError }, { count: documentsCount, error: documentsError }, { count: remindersCount, error: remindersError }] =
        await Promise.all([
          supabase.from('warranties').select('id', { count: 'exact', head: true }).eq('user_id', userId),
          supabase.from('documents').select('id', { count: 'exact', head: true }).eq('user_id', userId).is('warranty_id', null),
          supabase.from('reminders').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        ]);

      if (warrantiesError) throw warrantiesError;
      if (documentsError) throw documentsError;
      if (remindersError) throw remindersError;

      return {
        data: {
          warranties: warrantiesCount || 0,
          documents: documentsCount || 0,
          reminders: remindersCount || 0,
        },
        error: null,
      };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  async updateProfile(input: { fullName?: string; avatar?: { uri: string; name: string; type: string } | null }) {
    try {
      const { session, setSession } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      let avatarUrl = session.user.user_metadata?.avatar_url || null;

      if (input.avatar) {
        const formData = new FormData();
        formData.append('file', {
          uri: input.avatar.uri,
          name: input.avatar.name,
          type: input.avatar.type || 'image/jpeg',
        } as any);

        const filePath = `${session.user.id}/profile/avatar_${Date.now()}_${input.avatar.name}`;
        const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, formData);
        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from('documents').getPublicUrl(filePath);
        avatarUrl = publicUrl;
      }

      const nextMetadata = {
        ...session.user.user_metadata,
        full_name: input.fullName?.trim() || session.user.user_metadata?.full_name || '',
        avatar_url: avatarUrl,
      };

      const { data, error } = await supabase.auth.updateUser({ data: nextMetadata });
      if (error) throw error;

      const refreshed = await supabase.auth.getSession();
      if (refreshed.data.session) setSession(refreshed.data.session);

      return { data, error: null };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  async updatePassword(password: string) {
    try {
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error };
    }
  },
};
