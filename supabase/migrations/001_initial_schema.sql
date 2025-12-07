-- XRef Initial Schema
-- Run this in Supabase SQL Editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extended from Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Main captured items table
CREATE TABLE public.items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Source information
  source_type TEXT NOT NULL CHECK (source_type IN ('twitter', 'web', 'manual')),
  original_url TEXT,

  -- Content snapshot
  title TEXT,
  content_text TEXT,
  content_html TEXT,
  author_name TEXT,
  author_handle TEXT,
  author_avatar_url TEXT,
  media_urls TEXT[],

  -- User input
  user_note TEXT,

  -- Processing status
  processing_status TEXT DEFAULT 'pending'
    CHECK (processing_status IN ('pending', 'fetching', 'processing', 'completed', 'failed')),
  processing_error TEXT,

  -- Timestamps
  captured_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  content_fetched_at TIMESTAMP WITH TIME ZONE,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tags table
CREATE TABLE public.tags (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6366f1',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, name)
);

-- Item-Tag junction table
CREATE TABLE public.item_tags (
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  PRIMARY KEY (item_id, tag_id)
);

-- AI Agent outputs table
CREATE TABLE public.agent_outputs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE NOT NULL,

  -- AI-generated content
  summary TEXT,
  key_insights TEXT[],
  suggested_tags TEXT[],
  sentiment TEXT,
  topics TEXT[],
  related_context TEXT,

  -- Processing metadata
  model_used TEXT,
  tokens_used INTEGER,
  processing_time_ms INTEGER,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_items_user_id ON public.items(user_id);
CREATE INDEX idx_items_processing_status ON public.items(processing_status);
CREATE INDEX idx_items_captured_at ON public.items(captured_at DESC);
CREATE INDEX idx_item_tags_item_id ON public.item_tags(item_id);
CREATE INDEX idx_item_tags_tag_id ON public.item_tags(tag_id);
CREATE INDEX idx_agent_outputs_item_id ON public.agent_outputs(item_id);

-- Row Level Security (RLS) policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_outputs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Items policies
CREATE POLICY "Users can view own items" ON public.items
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own items" ON public.items
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own items" ON public.items
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own items" ON public.items
  FOR DELETE USING (auth.uid() = user_id);

-- Tags policies
CREATE POLICY "Users can view own tags" ON public.tags
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tags" ON public.tags
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tags" ON public.tags
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own tags" ON public.tags
  FOR DELETE USING (auth.uid() = user_id);

-- Item_tags policies
CREATE POLICY "Users can view own item_tags" ON public.item_tags
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.items WHERE id = item_id AND user_id = auth.uid())
  );
CREATE POLICY "Users can insert own item_tags" ON public.item_tags
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.items WHERE id = item_id AND user_id = auth.uid())
  );
CREATE POLICY "Users can delete own item_tags" ON public.item_tags
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.items WHERE id = item_id AND user_id = auth.uid())
  );

-- Agent outputs policies
CREATE POLICY "Users can view own agent_outputs" ON public.agent_outputs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.items WHERE id = item_id AND user_id = auth.uid())
  );

-- Service role policies for Edge Functions
CREATE POLICY "Service role can insert agent_outputs" ON public.agent_outputs
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Service role can update items processing" ON public.items
  FOR UPDATE USING (true);

-- Trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
