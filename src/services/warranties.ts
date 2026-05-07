import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';

export interface WarrantyInput {
  title: string;
  provider: string;
  purchase_date: string;
  expiry_date: string;
  notes: string;
  category: string;
}

export interface DocumentUpload {
  uri: string;
  type: string; // 'image/jpeg', 'application/pdf', etc.
  name: string;
}

export const WarrantiesService = {
  async getWarranties() {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('warranties')
        .select('*, documents(*)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      console.error('Error fetching warranties:', error.message);
      return { data: null, error };
    }
  },

  async getWarrantyById(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('warranties')
        .select('*, documents(*)')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      console.error('Error fetching warranty:', error.message);
      return { data: null, error };
    }
  },

  async updateWarranty(id: string, updates: Partial<WarrantyInput>) {
    try {
      const { data, error } = await supabase
        .from('warranties')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
        
      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      console.error('Error updating warranty:', error.message);
      return { data: null, error };
    }
  },

  async deleteWarranty(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      // Remove linked documents first to avoid FK constraint errors.
      const { data: docs, error: docsFetchError } = await supabase
        .from('documents')
        .select('id, file_url')
        .eq('warranty_id', id)
        .eq('user_id', session.user.id);

      if (docsFetchError) throw docsFetchError;

      if (docs && docs.length > 0) {
        const storagePaths = docs
          .map((doc) => {
            const marker = '/storage/v1/object/public/documents/';
            const idx = doc.file_url.indexOf(marker);
            return idx >= 0 ? decodeURIComponent(doc.file_url.slice(idx + marker.length)) : null;
          })
          .filter((path): path is string => Boolean(path));

        if (storagePaths.length > 0) {
          await supabase.storage.from('documents').remove(storagePaths);
        }

        const { error: docsDeleteError } = await supabase
          .from('documents')
          .delete()
          .eq('warranty_id', id)
          .eq('user_id', session.user.id);

        if (docsDeleteError) throw docsDeleteError;
      }

      const { error } = await supabase
        .from('warranties')
        .delete()
        .eq('id', id)
        .eq('user_id', session.user.id);
        
      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      console.error('Error deleting warranty:', error.message);
      return { error };
    }
  },

  async addWarrantyWithDocuments(warranty: WarrantyInput, documents: DocumentUpload[]) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const userId = session.user.id;

      // 1. Insert Warranty
      const { data: warrantyData, error: warrantyError } = await supabase
        .from('warranties')
        .insert({
          user_id: userId,
          title: warranty.title,
          provider: warranty.provider,
          purchase_date: warranty.purchase_date,
          expiry_date: warranty.expiry_date,
          notes: warranty.notes,
          category: warranty.category,
        })
        .select()
        .single();

      if (warrantyError) throw warrantyError;
      
      const warrantyId = warrantyData.id;

      // 2. Upload Documents to Storage & Insert into Documents table
      for (const doc of documents) {
        // Use FormData for reliable file uploads in React Native
        const formData = new FormData();
        formData.append('file', {
          uri: doc.uri,
          name: doc.name,
          type: doc.type || 'image/jpeg',
        } as any);

        const safeCategory = warranty.category ? warranty.category.toLowerCase().replace(/[^a-z0-9]/g, '-') : 'general';
        const filePath = `${userId}/${safeCategory}/${warrantyId}/${Date.now()}_${doc.name}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, formData);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(filePath);

        // Insert document record
        const { error: docError } = await supabase
          .from('documents')
          .insert({
            user_id: userId,
            warranty_id: warrantyId,
            file_url: publicUrl,
            document_type: doc.type,
          });

        if (docError) throw docError;
      }

      return { data: warrantyData, error: null };
    } catch (error: any) {
      console.error('Error adding warranty:', error.message);
      return { data: null, error };
    }
  },

  async updateWarrantyWithDocuments(
    id: string,
    updates: Partial<WarrantyInput>,
    documents: DocumentUpload[] = []
  ) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data: updatedWarranty, error: updateError } = await supabase
        .from('warranties')
        .update(updates)
        .eq('id', id)
        .eq('user_id', session.user.id)
        .select()
        .single();

      if (updateError) throw updateError;

      if (documents.length > 0) {
        for (const doc of documents) {
          const formData = new FormData();
          formData.append('file', {
            uri: doc.uri,
            name: doc.name,
            type: doc.type || 'image/jpeg',
          } as any);

          const safeCategory = updates.category
            ? updates.category.toLowerCase().replace(/[^a-z0-9]/g, '-')
            : 'general';
          const filePath = `${session.user.id}/${safeCategory}/${id}/${Date.now()}_${doc.name}`;

          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(filePath, formData);

          if (uploadError) throw uploadError;

          const {
            data: { publicUrl },
          } = supabase.storage.from('documents').getPublicUrl(filePath);

          const { error: docError } = await supabase.from('documents').insert({
            user_id: session.user.id,
            warranty_id: id,
            file_url: publicUrl,
            document_type: doc.type,
          });

          if (docError) throw docError;
        }
      }

      return { data: updatedWarranty, error: null };
    } catch (error: any) {
      console.error('Error updating warranty with documents:', error.message);
      return { data: null, error };
    }
  }
};
