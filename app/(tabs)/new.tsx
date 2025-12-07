import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useItems } from '@/hooks/useItems';
import { useColorScheme } from '@/components/useColorScheme';

export default function NewIdeaScreen() {
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const { captureItem } = useItems();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert('Error', 'Please enter your idea');
      return;
    }

    setSaving(true);
    try {
      await captureItem('manual', null, content.trim());
      setContent('');
      Alert.alert('Saved', 'Your idea has been captured', [
        {
          text: 'OK',
          onPress: () => router.push('/(tabs)'),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save idea');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, isDark && styles.containerDark]}
    >
      <View style={styles.content}>
        <Text style={[styles.label, isDark && styles.textLight]}>
          What's on your mind?
        </Text>
        <TextInput
          style={[
            styles.input,
            isDark && styles.inputDark,
            isDark && styles.textLight,
          ]}
          placeholder="Type your idea, insight, or thought..."
          placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
          autoFocus
          editable={!saving}
        />

        <TouchableOpacity
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Save Idea</Text>
          )}
        </TouchableOpacity>

        <Text style={[styles.hint, isDark && styles.textMuted]}>
          Your idea will be analyzed by AI to add tags and insights
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  containerDark: {
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
    marginBottom: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    lineHeight: 24,
    backgroundColor: '#fff',
    maxHeight: 300,
  },
  inputDark: {
    backgroundColor: '#1a1a1a',
    borderColor: '#333',
  },
  button: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
  },
  textLight: {
    color: '#fff',
  },
  textMuted: {
    color: '#9ca3af',
  },
});
