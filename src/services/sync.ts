import AsyncStorage from '@react-native-async-storage/async-storage';
import { WarrantiesService } from './warranties';
import { VaultService } from './vault';
import { RemindersService } from './reminders';

const QUEUE_KEY = '@sync_queue';
const CACHE_PREFIX = '@cache_';

export interface SyncTask {
  id: string;
  type: 'ADD_WARRANTY' | 'ADD_VAULT' | 'ADD_REMINDER';
  data: any;
  timestamp: number;
}

export const SyncService = {
  async addToQueue(type: SyncTask['type'], data: any) {
    try {
      const queueJson = await AsyncStorage.getItem(QUEUE_KEY);
      const queue: SyncTask[] = queueJson ? JSON.parse(queueJson) : [];
      
      const newTask: SyncTask = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        data,
        timestamp: Date.now(),
      };
      
      queue.push(newTask);
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      console.log(`Task added to sync queue: ${type}`);
    } catch (error) {
      console.error('Error adding to sync queue:', error);
    }
  },

  async getQueue(): Promise<SyncTask[]> {
    try {
      const queueJson = await AsyncStorage.getItem(QUEUE_KEY);
      return queueJson ? JSON.parse(queueJson) : [];
    } catch (error) {
      console.error('Error getting sync queue:', error);
      return [];
    }
  },

  async removeFromQueue(taskId: string) {
    try {
      const queue = await this.getQueue();
      const updatedQueue = queue.filter(task => task.id !== taskId);
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(updatedQueue));
    } catch (error) {
      console.error('Error removing from sync queue:', error);
    }
  },

  async isOnline(): Promise<boolean> {
    try {
      const response = await fetch('https://www.google.com', { method: 'HEAD', mode: 'no-cors' });
      return !!response;
    } catch (error) {
      return false;
    }
  },

  async processQueue() {
    const online = await this.isOnline();
    if (!online) return;

    const queue = await this.getQueue();
    if (queue.length === 0) return;

    console.log(`Processing ${queue.length} sync tasks...`);

    for (const task of queue) {
      try {
        let error = null;
        switch (task.type) {
          case 'ADD_WARRANTY':
            const { error: wErr } = await WarrantiesService.addWarrantyWithDocuments(
              task.data.payload,
              task.data.uploadedFiles
            );
            error = wErr;
            break;
          case 'ADD_VAULT':
            const { error: vErr } = await VaultService.addVaultDocuments(
              task.data.category,
              task.data.uploadedFiles,
              task.data.title
            );
            error = vErr;
            break;
          case 'ADD_REMINDER':
            const { error: rErr } = await RemindersService.saveReminder({
              date: task.data.date,
              time: task.data.time,
              metadata: task.data.metadata,
            });
            error = rErr;
            break;
        }

        if (!error) {
          await this.removeFromQueue(task.id);
          console.log(`Successfully synced task: ${task.id}`);
        } else {
          console.error(`Failed to sync task ${task.id}:`, error);
        }
      } catch (err) {
        console.error(`Error processing task ${task.id}:`, err);
      }
    }
  },

  async cacheData(key: string, data: any) {
    try {
      await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(data));
    } catch (error) {
      console.error(`Error caching data for ${key}:`, error);
    }
  },

  async getCachedData(key: string) {
    try {
      const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error(`Error getting cached data for ${key}:`, error);
      return null;
    }
  }
};
