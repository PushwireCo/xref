import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { Item } from '@/lib/types';

interface ItemCardProps {
  item: Item;
  onPress: () => void;
}

function getSourceIcon(sourceType: string): keyof typeof FontAwesome.glyphMap {
  switch (sourceType) {
    case 'twitter':
      return 'twitter';
    case 'web':
      return 'globe';
    case 'manual':
      return 'lightbulb-o';
    default:
      return 'file-text-o';
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return '#10b981';
    case 'processing':
    case 'fetching':
      return '#f59e0b';
    case 'failed':
      return '#ef4444';
    default:
      return '#6b7280';
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

export function ItemCard({ item, onPress }: ItemCardProps) {
  const agentOutput = item.agent_outputs?.[0];
  const hasAgentSummary = agentOutput?.summary;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.sourceContainer}>
          <FontAwesome
            name={getSourceIcon(item.source_type)}
            size={16}
            color="#6366f1"
          />
          {item.author_handle && (
            <Text style={styles.author}>@{item.author_handle}</Text>
          )}
        </View>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: getStatusColor(item.processing_status) },
            ]}
          />
          <Text style={styles.time}>{formatDate(item.captured_at)}</Text>
        </View>
      </View>

      {item.title && (
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
      )}

      <Text style={styles.content} numberOfLines={3}>
        {item.content_text || item.user_note || 'No content yet...'}
      </Text>

      {hasAgentSummary && (
        <View style={styles.aiSection}>
          <FontAwesome name="magic" size={12} color="#6366f1" />
          <Text style={styles.aiSummary} numberOfLines={2}>
            {agentOutput.summary}
          </Text>
        </View>
      )}

      {item.media_urls && item.media_urls.length > 0 && (
        <View style={styles.mediaPreview}>
          <Image
            source={{ uri: item.media_urls[0] }}
            style={styles.mediaImage}
            resizeMode="cover"
          />
          {item.media_urls.length > 1 && (
            <View style={styles.mediaCount}>
              <Text style={styles.mediaCountText}>
                +{item.media_urls.length - 1}
              </Text>
            </View>
          )}
        </View>
      )}

      {agentOutput?.suggested_tags && agentOutput.suggested_tags.length > 0 && (
        <View style={styles.tags}>
          {agentOutput.suggested_tags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sourceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  author: {
    fontSize: 13,
    color: '#6366f1',
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  time: {
    fontSize: 12,
    color: '#9ca3af',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
    marginBottom: 4,
  },
  content: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  aiSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  aiSummary: {
    flex: 1,
    fontSize: 13,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  mediaPreview: {
    marginTop: 12,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  mediaImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#f3f4f6',
  },
  mediaCount: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  mediaCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  tag: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: '#6b7280',
  },
});
