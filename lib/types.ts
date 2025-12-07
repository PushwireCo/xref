export type SourceType = 'twitter' | 'web' | 'manual';

export type ProcessingStatus =
  | 'pending'
  | 'fetching'
  | 'processing'
  | 'completed'
  | 'failed';

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: string;
  user_id: string;
  source_type: SourceType;
  original_url: string | null;
  title: string | null;
  content_text: string | null;
  content_html: string | null;
  author_name: string | null;
  author_handle: string | null;
  author_avatar_url: string | null;
  media_urls: string[] | null;
  user_note: string | null;
  processing_status: ProcessingStatus;
  processing_error: string | null;
  captured_at: string;
  content_fetched_at: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations
  agent_outputs?: AgentOutput[];
  item_tags?: { tags: Tag }[];
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface ItemTag {
  item_id: string;
  tag_id: string;
  created_at: string;
}

export interface AgentOutput {
  id: string;
  item_id: string;
  summary: string | null;
  key_insights: string[] | null;
  suggested_tags: string[] | null;
  sentiment: string | null;
  topics: string[] | null;
  related_context: string | null;
  model_used: string | null;
  tokens_used: number | null;
  processing_time_ms: number | null;
  created_at: string;
}
