import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

// App Group identifier for sharing auth between main app and share extension
const APP_GROUP = 'group.co.pushwire.xref';

const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(key, {
        keychainAccessGroup: APP_GROUP,
      } as SecureStore.SecureStoreOptions);
    } catch {
      // Fallback to regular storage if app group fails
      return await SecureStore.getItemAsync(key);
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessGroup: APP_GROUP,
      } as SecureStore.SecureStoreOptions);
    } catch {
      // Fallback to regular storage if app group fails
      await SecureStore.setItemAsync(key, value);
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key, {
        keychainAccessGroup: APP_GROUP,
      } as SecureStore.SecureStoreOptions);
    } catch {
      // Fallback to regular storage if app group fails
      await SecureStore.deleteItemAsync(key);
    }
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
