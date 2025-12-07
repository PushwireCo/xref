import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error: any) {
            Alert.alert('Error', error.message);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, isDark && styles.containerDark]}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.section, isDark && styles.sectionDark]}>
        <Text style={[styles.sectionTitle, isDark && styles.textMuted]}>
          Account
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <View style={styles.row}>
            <FontAwesome
              name="user-circle"
              size={20}
              color={isDark ? '#9ca3af' : '#6b7280'}
            />
            <Text style={[styles.rowText, isDark && styles.textLight]}>
              {user?.email || 'Unknown'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.section, isDark && styles.sectionDark]}>
        <Text style={[styles.sectionTitle, isDark && styles.textMuted]}>
          About
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <View style={styles.row}>
            <FontAwesome
              name="info-circle"
              size={20}
              color={isDark ? '#9ca3af' : '#6b7280'}
            />
            <Text style={[styles.rowText, isDark && styles.textLight]}>
              XRef v1.0.0
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.signOutButton, isDark && styles.signOutButtonDark]}
        onPress={handleSignOut}
      >
        <FontAwesome name="sign-out" size={18} color="#ef4444" />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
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
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionDark: {},
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  cardDark: {
    backgroundColor: '#1a1a1a',
    borderColor: '#333',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  rowText: {
    fontSize: 16,
    color: '#111',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  signOutButtonDark: {
    backgroundColor: '#1a1a1a',
    borderColor: '#7f1d1d',
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
  textLight: {
    color: '#fff',
  },
  textMuted: {
    color: '#9ca3af',
  },
});
