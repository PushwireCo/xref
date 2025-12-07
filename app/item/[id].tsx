import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useItem } from '@/hooks/useItems';
import { useColorScheme } from '@/components/useColorScheme';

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

function getStatusInfo(status: string): { color: string; label: string } {
  switch (status) {
    case 'completed':
      return { color: '#10b981', label: 'Processed' };
    case 'processing':
      return { color: '#f59e0b', label: 'Processing...' };
    case 'fetching':
      return { color: '#f59e0b', label: 'Fetching...' };
    case 'failed':
      return { color: '#ef4444', label: 'Failed' };
    default:
      return { color: '#6b7280', label: 'Pending' };
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString();
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { item, loading, error } = useItem(id);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  if (loading) {
    return (
      <View style={[styles.container, isDark && styles.containerDark, styles.center]}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (error || !item) {
    return (
      <View style={[styles.container, isDark && styles.containerDark, styles.center]}>
        <Text style={[styles.errorText, isDark && styles.textLight]}>
          {error || 'Item not found'}
        </Text>
      </View>
    );
  }

  const agentOutput = item.agent_outputs?.[0];
  const status = getStatusInfo(item.processing_status);

  return (
    <ScrollView
      style={[styles.container, isDark && styles.containerDark]}
      contentContainerStyle={styles.content}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.sourceRow}>
          <FontAwesome
            name={getSourceIcon(item.source_type)}
            size={18}
            color="#6366f1"
          />
          <Text style={[styles.sourceLabel, isDark && styles.textMuted]}>
            {item.source_type === 'twitter'
              ? 'Tweet'
              : item.source_type === 'web'
              ? 'Web'
              : 'Idea'}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: status.color }]}>
            <Text style={styles.statusText}>{status.label}</Text>
          </View>
        </View>
        <Text style={[styles.date, isDark && styles.textMuted]}>
          {formatDate(item.captured_at)}
        </Text>
      </View>

      {/* Author */}
      {item.author_name && (
        <View style={[styles.authorCard, isDark && styles.cardDark]}>
          {item.author_avatar_url && (
            <Image
              source={{ uri: item.author_avatar_url }}
              style={styles.avatar}
            />
          )}
          <View>
            <Text style={[styles.authorName, isDark && styles.textLight]}>
              {item.author_name}
            </Text>
            {item.author_handle && (
              <Text style={[styles.authorHandle, isDark && styles.textMuted]}>
                @{item.author_handle}
              </Text>
            )}
          </View>
        </View>
      )}

      {/* Title */}
      {item.title && (
        <Text style={[styles.title, isDark && styles.textLight]}>
          {item.title}
        </Text>
      )}

      {/* Content */}
      <View style={[styles.contentCard, isDark && styles.cardDark]}>
        <Text style={[styles.contentText, isDark && styles.textLight]}>
          {item.content_text || item.user_note || 'No content available'}
        </Text>
      </View>

      {/* User Note */}
      {item.user_note && item.content_text && (
        <View style={[styles.noteCard, isDark && styles.cardDark]}>
          <View style={styles.noteHeader}>
            <FontAwesome name="sticky-note-o" size={14} color="#6366f1" />
            <Text style={[styles.noteLabel, isDark && styles.textMuted]}>
              Your Note
            </Text>
          </View>
          <Text style={[styles.noteText, isDark && styles.textLight]}>
            {item.user_note}
          </Text>
        </View>
      )}

      {/* Media */}
      {item.media_urls && item.media_urls.length > 0 && (
        <View style={styles.mediaSection}>
          {item.media_urls.map((url, index) => (
            <Image
              key={index}
              source={{ uri: url }}
              style={styles.mediaImage}
              resizeMode="cover"
            />
          ))}
        </View>
      )}

      {/* Original URL */}
      {item.original_url && (
        <TouchableOpacity
          style={[styles.linkCard, isDark && styles.cardDark]}
          onPress={() => Linking.openURL(item.original_url!)}
        >
          <FontAwesome name="external-link" size={14} color="#6366f1" />
          <Text style={styles.linkText} numberOfLines={1}>
            {item.original_url}
          </Text>
        </TouchableOpacity>
      )}

      {/* AI Analysis */}
      {agentOutput && (
        <View style={styles.aiSection}>
          <View style={styles.aiHeader}>
            <FontAwesome name="magic" size={16} color="#6366f1" />
            <Text style={[styles.aiTitle, isDark && styles.textLight]}>
              AI Analysis
            </Text>
          </View>

          {agentOutput.summary && (
            <View style={[styles.aiCard, isDark && styles.cardDark]}>
              <Text style={[styles.aiLabel, isDark && styles.textMuted]}>
                Summary
              </Text>
              <Text style={[styles.aiText, isDark && styles.textLight]}>
                {agentOutput.summary}
              </Text>
            </View>
          )}

          {agentOutput.key_insights && agentOutput.key_insights.length > 0 && (
            <View style={[styles.aiCard, isDark && styles.cardDark]}>
              <Text style={[styles.aiLabel, isDark && styles.textMuted]}>
                Key Insights
              </Text>
              {agentOutput.key_insights.map((insight, index) => (
                <View key={index} style={styles.insightRow}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text style={[styles.aiText, isDark && styles.textLight]}>
                    {insight}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {agentOutput.related_context && (
            <View style={[styles.aiCard, isDark && styles.cardDark]}>
              <Text style={[styles.aiLabel, isDark && styles.textMuted]}>
                Why This Matters
              </Text>
              <Text style={[styles.aiText, isDark && styles.textLight]}>
                {agentOutput.related_context}
              </Text>
            </View>
          )}

          {agentOutput.suggested_tags && agentOutput.suggested_tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {agentOutput.suggested_tags.map((tag, index) => (
                <View key={index} style={[styles.tag, isDark && styles.tagDark]}>
                  <Text style={[styles.tagText, isDark && styles.textMuted]}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {agentOutput.sentiment && (
            <Text style={[styles.sentiment, isDark && styles.textMuted]}>
              Sentiment: {agentOutput.sentiment}
            </Text>
          )}
        </View>
      )}

      {/* Processing indicator */}
      {(item.processing_status === 'processing' ||
        item.processing_status === 'fetching') && (
        <View style={styles.processingCard}>
          <ActivityIndicator size="small" color="#6366f1" />
          <Text style={styles.processingText}>
            AI is analyzing this content...
          </Text>
        </View>
      )}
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 16,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sourceLabel: {
    fontSize: 14,
    color: '#6b7280',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
  },
  date: {
    fontSize: 13,
    color: '#9ca3af',
  },
  authorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111',
  },
  authorHandle: {
    fontSize: 13,
    color: '#6b7280',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
  },
  contentCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  cardDark: {
    backgroundColor: '#1a1a1a',
  },
  contentText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
  },
  noteCard: {
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  noteText: {
    fontSize: 14,
    color: '#78350f',
    lineHeight: 20,
  },
  mediaSection: {
    gap: 8,
    marginBottom: 12,
  },
  mediaImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  linkText: {
    flex: 1,
    fontSize: 13,
    color: '#6366f1',
  },
  aiSection: {
    marginTop: 8,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  aiCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  aiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  aiText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#374151',
  },
  insightRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  bulletPoint: {
    color: '#6366f1',
    fontSize: 14,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tag: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagDark: {
    backgroundColor: '#333',
  },
  tagText: {
    fontSize: 13,
    color: '#6b7280',
  },
  sentiment: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 12,
    textAlign: 'right',
  },
  processingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#eef2ff',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  processingText: {
    fontSize: 14,
    color: '#6366f1',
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
