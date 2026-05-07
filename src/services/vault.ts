import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';

export interface VaultDocumentUpload {
  uri: string;
  type: string;
  name: string;
}

const extractStoragePath = (fileUrl: string) => {
  const marker = '/storage/v1/object/public/documents/';
  const index = fileUrl.indexOf(marker);
  if (index < 0) return null;
  return decodeURIComponent(fileUrl.slice(index + marker.length));
};

const buildDisplayNamePrefix = (displayName?: string) => {
  if (!displayName) return '';
  const safeDisplayName = displayName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return safeDisplayName ? `${safeDisplayName}__` : '';
};

export const VaultService = {
  async getVaultDocuments() {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', session.user.id)
        .is('warranty_id', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      console.error('Error fetching vault documents:', error.message);
      return { data: null, error };
    }
  },

  async getVaultDocumentById(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .is('warranty_id', null)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      console.error('Error fetching vault document:', error.message);
      return { data: null, error };
    }
  },

  async addVaultDocuments(category: string, files: VaultDocumentUpload[], displayName?: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const userId = session.user.id;
      const savedDocs: any[] = [];

      for (const file of files) {
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          name: file.name,
          type: file.type || 'application/octet-stream',
        } as any);

        const safeCategory = category ? category.toLowerCase().replace(/[^a-z0-9]/g, '-') : 'other';
        const displayPrefix = buildDisplayNamePrefix(displayName);
        const filePath = `${userId}/vault/${safeCategory}/${displayPrefix}${Date.now()}_${file.name}`;

        const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, formData);
        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from('documents').getPublicUrl(filePath);

        const { data: inserted, error: docError } = await supabase
          .from('documents')
          .insert({
            user_id: userId,
            warranty_id: null,
            file_url: publicUrl,
            document_type: file.type,
          })
          .select()
          .single();

        if (docError) throw docError;
        savedDocs.push(inserted);
      }

      return { data: savedDocs, error: null };
    } catch (error: any) {
      console.error('Error adding vault documents:', error.message);
      return { data: null, error };
    }
  },

  async deleteVaultDocument(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data: doc, error: fetchError } = await supabase
        .from('documents')
        .select('file_url')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .is('warranty_id', null)
        .single();

      if (fetchError) throw fetchError;

      const marker = '/storage/v1/object/public/documents/';
      const index = doc.file_url.indexOf(marker);
      if (index >= 0) {
        const path = decodeURIComponent(doc.file_url.slice(index + marker.length));
        await supabase.storage.from('documents').remove([path]);
      }

      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id)
        .eq('user_id', session.user.id)
        .is('warranty_id', null);

      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      console.error('Error deleting vault document:', error.message);
      return { error };
    }
  },

  async updateVaultDocument(
    id: string,
    options: {
      displayName?: string;
      replacementFile?: VaultDocumentUpload | null;
      category?: string;
    }
  ) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data: doc, error: fetchError } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .is('warranty_id', null)
        .single();

      if (fetchError) throw fetchError;

      const currentPath = extractStoragePath(doc.file_url);
      if (!currentPath) throw new Error('Unable to resolve document storage path');

      const pathParts = currentPath.split('/');
      const currentFileName = pathParts[pathParts.length - 1];
      const baseVaultPath = pathParts.slice(0, 2).join('/'); // userId/vault
      const currentCategory = pathParts[2] || 'other';
      const nextCategory = (options.category || currentCategory || 'other')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-');
      const folderPath = `${baseVaultPath}/${nextCategory}`;

      let targetFileName = currentFileName;
      const prefix = buildDisplayNamePrefix(options.displayName);
      if (options.displayName) {
        const baseWithoutPrefix = currentFileName.includes('__')
          ? currentFileName.split('__').slice(1).join('__')
          : currentFileName;
        targetFileName = `${prefix}${baseWithoutPrefix}`;
      }

      let updatedType = doc.document_type;

      if (options.replacementFile) {
        const formData = new FormData();
        formData.append('file', {
          uri: options.replacementFile.uri,
          name: options.replacementFile.name,
          type: options.replacementFile.type || 'application/octet-stream',
        } as any);

        const replacementNamePart = targetFileName.includes('__')
          ? targetFileName.split('__').slice(0, 1).join('__') + '__'
          : '';
        const finalFileName = `${replacementNamePart}${Date.now()}_${options.replacementFile.name}`;
        const nextPath = `${folderPath}/${finalFileName}`;

        const { error: uploadError } = await supabase.storage.from('documents').upload(nextPath, formData);
        if (uploadError) throw uploadError;

        await supabase.storage.from('documents').remove([currentPath]);

        const {
          data: { publicUrl },
        } = supabase.storage.from('documents').getPublicUrl(nextPath);

        updatedType = options.replacementFile.type || doc.document_type;
        const { data, error } = await supabase
          .from('documents')
          .update({
            file_url: publicUrl,
            document_type: updatedType,
          })
          .eq('id', id)
          .eq('user_id', session.user.id)
          .is('warranty_id', null)
          .select()
          .single();

        if (error) throw error;
        return { data, error: null };
      }

      if ((options.displayName && targetFileName !== currentFileName) || nextCategory !== currentCategory) {
        const nextPath = `${folderPath}/${targetFileName}`;
        const { error: moveError } = await supabase.storage.from('documents').move(currentPath, nextPath);
        if (moveError) throw moveError;

        const {
          data: { publicUrl },
        } = supabase.storage.from('documents').getPublicUrl(nextPath);

        const { data, error } = await supabase
          .from('documents')
          .update({
            file_url: publicUrl,
          })
          .eq('id', id)
          .eq('user_id', session.user.id)
          .is('warranty_id', null)
          .select()
          .single();

        if (error) throw error;
        return { data, error: null };
      }

      return { data: doc, error: null };
    } catch (error: any) {
      console.error('Error updating vault document:', error.message);
      return { data: null, error };
    }
  },
};
