import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { close, type InitialProps } from 'expo-share-extension';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

const APP_GROUP = 'group.co.pushwire.xref';
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

type SourceType = 'twitter' | 'web' | 'manual';

function detectSourceType(url: string | undefined): SourceType {
  if (!url) return 'manual';
  if (url.includes('twitter.com') || url.includes('x.com')) {
    return 'twitter';
  }
  return 'web';
}

export default function ShareExtension({ url, text }: InitialProps) {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const loadAuth = async () => {
      try {
        // Try to get auth token from shared app group
        const token = await SecureStore.getItemAsync(
          'supabase.auth.token',
          { keychainAccessGroup: APP_GROUP } as SecureStore.SecureStoreOptions
        );
        setAuthToken(token);
      } catch (e) {
        console.log('Could not load auth token', e);
        // Try without app group as fallback
        try {
          const token = await SecureStore.getItemAsync('supabase.auth.token');
          setAuthToken(token);
        } catch {
          // No token available
        }
      } finally {
        setCheckingAuth(false);
      }
    };
    loadAuth();
  }, []);

  const handleSave = async () => {
    if (!authToken) {
      Alert.alert(
        'Sign In Required',
        'Please open the XRef app and sign in first.',
        [{ text: 'OK', onPress: close }]
      );
      return;
    }

    setLoading(true);

    try {
      // Parse the stored session
      let session;
      try {
        session = JSON.parse(authToken);
      } catch {
        throw new Error('Invalid session data');
      }

      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      });

      // Verify user is authenticated
      const { data: { user }, error: userError } = await supabase.auth.getUser(
        session.access_token
      );

      if (userError || !user) {
        throw new Error('Session expired. Please sign in again.');
      }

      const sourceType = detectSourceType(url);

      // Insert the item
      const { error: insertError } = await supabase.from('items').insert({
        user_id: user.id,
        source_type: sourceType,
        original_url: url || null,
        user_note: note || text || null,
        content_text: text || null,
        processing_status: 'pending',
      });

      if (insertError) {
        throw insertError;
      }

      // Close the share extension
      close();
    } catch (error: any) {
      console.error('Save error:', error);
      Alert.alert('Error', error.message || 'Failed to save. Please try again.');
      setLoading(false);
    }
  };

  const handleCancel = () => {
    close();
  };

  if (checkingAuth) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (!authToken) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>XRef</Text>
        <Text style={styles.message}>
          Please open the XRef app and sign in to save items.
        </Text>
        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
          <Text style={styles.cancelButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Save to XRef</Text>

      {url && (
        <View style={styles.urlContainer}>
          <Text style={styles.urlLabel}>
            {detectSourceType(url) === 'twitter' ? 'Tweet' : 'Link'}
          </Text>
          <Text style={styles.urlText} numberOfLines={2}>
            {url}
          </Text>
        </View>
      )}

      {text && !url && (
        <View style={styles.textPreview}>
          <Text style={styles.textPreviewContent} numberOfLines={3}>
            {text}
          </Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Add a note (optional)"
        placeholderTextColor="#9ca3af"
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={3}
        editable={!loading}
        textAlignVertical="top"
      />

      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancel}
          disabled={loading}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  urlContainer: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  urlLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6366f1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  urlText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 18,
  },
  textPreview: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  textPreviewContent: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    backgroundColor: '#fafafa',
    color: '#111',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
  },
  saveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#6366f1',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
