import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const memoryStore = new Map<string, string>();

const getWebStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

export const secureAuthStorage = {
  getItem: async (key: string) => {
    if (Platform.OS === 'web') {
      return getWebStorage()?.getItem(key) ?? memoryStore.get(key) ?? null;
    }

    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (storage) {
        storage.setItem(key, value);
      } else {
        memoryStore.set(key, value);
      }
      return;
    }

    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string) => {
    if (Platform.OS === 'web') {
      getWebStorage()?.removeItem(key);
      memoryStore.delete(key);
      return;
    }

    await SecureStore.deleteItemAsync(key);
  },
};
