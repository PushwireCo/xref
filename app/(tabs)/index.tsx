import React from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useItems } from '@/hooks/useItems';
import { ItemCard } from '@/components/ItemCard';
import { Item } from '@/lib/types';
import { useColorScheme } from '@/components/useColorScheme';

export default function InboxScreen() {
  const { items, loading, error, refetch } = useItems();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const handleItemPress = (item: Item) => {
    router.push(`/item/${item.id}`);
  };

  const renderItem = ({ item }: { item: Item }) => (
    <ItemCard item={item} onPress={() => handleItemPress(item)} />
  );

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={[styles.emptyTitle, isDark && styles.textLight]}>
          No items yet
        </Text>
        <Text style={[styles.emptySubtitle, isDark && styles.textMuted]}>
          Share a tweet or URL to XRef, or add a new idea
        </Text>
      </View>
    );
  };

  if (error) {
    return (
      <View
        style={[styles.container, isDark && styles.containerDark, styles.center]}
      >
        <Text style={[styles.errorText, isDark && styles.textLight]}>
          {error}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            tintColor="#6366f1"
          />
        }
        contentContainerStyle={[
          styles.list,
          items.length === 0 && styles.listEmpty,
        ]}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />
    </View>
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  listEmpty: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
  },
  textLight: {
    color: '#fff',
  },
  textMuted: {
    color: '#9ca3af',
  },
});
