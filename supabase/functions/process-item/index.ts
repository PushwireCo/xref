import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Anthropic from 'npm:@anthropic-ai/sdk';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: {
    id: string;
    user_id: string;
    source_type: 'twitter' | 'web' | 'manual';
    original_url: string | null;
    user_note: string | null;
    content_text: string | null;
  };
  schema: string;
  old_record: null;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: WebhookPayload = await req.json();
    const { record } = payload;

    console.log('Processing item:', record.id);

    // Initialize Supabase client with service role
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Update status to fetching
    await supabaseAdmin
      .from('items')
      .update({ processing_status: 'fetching' })
      .eq('id', record.id);

    let fetchedContent: {
      title: string | null;
      content_text: string | null;
      author_name: string | null;
      author_handle: string | null;
      media_urls: string[] | null;
    } | null = null;

    // Fetch content based on source type
    if (record.original_url) {
      if (record.source_type === 'twitter') {
        fetchedContent = await fetchTwitterContent(record.original_url);
      } else if (record.source_type === 'web') {
        fetchedContent = await fetchWebContent(record.original_url);
      }
    }

    // Update item with fetched content
    if (fetchedContent) {
      await supabaseAdmin
        .from('items')
        .update({
          title: fetchedContent.title,
          content_text: fetchedContent.content_text || record.content_text,
          author_name: fetchedContent.author_name,
          author_handle: fetchedContent.author_handle,
          media_urls: fetchedContent.media_urls,
          content_fetched_at: new Date().toISOString(),
          processing_status: 'processing',
        })
        .eq('id', record.id);
    } else {
      await supabaseAdmin
        .from('items')
        .update({ processing_status: 'processing' })
        .eq('id', record.id);
    }

    // Get the content to analyze
    const contentToAnalyze =
      fetchedContent?.content_text || record.content_text || record.user_note || '';

    if (!contentToAnalyze) {
      // Nothing to analyze, mark as completed
      await supabaseAdmin
        .from('items')
        .update({
          processing_status: 'completed',
          processed_at: new Date().toISOString(),
        })
        .eq('id', record.id);

      return new Response(JSON.stringify({ success: true, skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Run Claude AI analysis
    const aiResult = await runClaudeAnalysis(
      contentToAnalyze,
      record.source_type,
      record.original_url
    );

    // Store AI output
    await supabaseAdmin.from('agent_outputs').insert({
      item_id: record.id,
      summary: aiResult.summary,
      key_insights: aiResult.key_insights,
      suggested_tags: aiResult.suggested_tags,
      sentiment: aiResult.sentiment,
      topics: aiResult.topics,
      related_context: aiResult.related_context,
      model_used: aiResult.model_used,
      tokens_used: aiResult.tokens_used,
    });

    // Update final status
    await supabaseAdmin
      .from('items')
      .update({
        processing_status: 'completed',
        processed_at: new Date().toISOString(),
      })
      .eq('id', record.id);

    console.log('Successfully processed item:', record.id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Processing error:', error);

    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

// Twitter content fetching using oEmbed (free, limited data)
async function fetchTwitterContent(url: string) {
  try {
    // Use Twitter oEmbed API
    const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`;
    const response = await fetch(oembedUrl);

    if (!response.ok) {
      console.log('Twitter oEmbed failed:', response.status);
      return null;
    }

    const oembed = await response.json();

    // Parse author from oembed response
    const authorMatch = oembed.author_url?.match(/twitter\.com\/(\w+)/) ||
      oembed.author_url?.match(/x\.com\/(\w+)/);

    // Strip HTML from the embedded content to get plain text
    const plainText = oembed.html
      ?.replace(/<blockquote[^>]*>/gi, '')
      .replace(/<\/blockquote>/gi, '')
      .replace(/<a[^>]*>.*?<\/a>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&mdash;.*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      title: `Tweet by ${oembed.author_name}`,
      content_text: plainText || null,
      author_name: oembed.author_name || null,
      author_handle: authorMatch ? authorMatch[1] : null,
      media_urls: null, // oEmbed doesn't provide media URLs
    };
  } catch (e) {
    console.error('Twitter fetch error:', e);
    return null;
  }
}

// Web content fetching
async function fetchWebContent(url: string) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; XRefBot/1.0)',
      },
    });

    if (!response.ok) {
      console.log('Web fetch failed:', response.status);
      return null;
    }

    const html = await response.text();

    // Extract metadata using regex
    const titleMatch =
      html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i) ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i);

    const descMatch =
      html.match(/<meta[^>]*property="og:description"[^>]*content="([^"]+)"/i) ||
      html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);

    const authorMatch = html.match(
      /<meta[^>]*name="author"[^>]*content="([^"]+)"/i
    );

    const imageMatch = html.match(
      /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i
    );

    // Extract main content (simplified)
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    let contentText = '';

    if (bodyMatch) {
      contentText = bodyMatch[1]
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<nav[\s\S]*?<\/nav>/gi, '')
        .replace(/<footer[\s\S]*?<\/footer>/gi, '')
        .replace(/<header[\s\S]*?<\/header>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 2000);
    }

    return {
      title: titleMatch?.[1] || url,
      content_text: descMatch?.[1] || contentText.substring(0, 500) || null,
      author_name: authorMatch?.[1] || null,
      author_handle: null,
      media_urls: imageMatch ? [imageMatch[1]] : null,
    };
  } catch (e) {
    console.error('Web fetch error:', e);
    return null;
  }
}

// Claude AI analysis
async function runClaudeAnalysis(
  content: string,
  sourceType: string,
  url: string | null
) {
  const anthropic = new Anthropic({
    apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
  });

  const systemPrompt = `You are an AI assistant that analyzes captured content (tweets, web articles, or user notes) for a founder/builder. Your job is to provide structured insights that help them:
1. Quickly understand the key points
2. Connect this content to their work areas (product, growth, design, etc.)
3. Identify actionable insights

Always respond in valid JSON format matching this structure:
{
  "summary": "Brief 1-2 sentence summary of the main point",
  "key_insights": ["insight 1", "insight 2", "insight 3"],
  "suggested_tags": ["tag1", "tag2", "tag3"],
  "sentiment": "positive|negative|neutral|mixed",
  "topics": ["topic1", "topic2"],
  "related_context": "Why this might be valuable or how it connects to common founder/builder work"
}

Keep responses concise and actionable. Focus on business/product/strategy relevance.`;

  const sourceLabel =
    sourceType === 'twitter'
      ? 'tweet'
      : sourceType === 'web'
      ? 'web article'
      : 'note/idea';

  const userPrompt = `Analyze this ${sourceLabel}:

${url ? `Source: ${url}` : ''}

Content:
${content.substring(0, 4000)}

Provide your analysis in JSON format.`;

  const startTime = Date.now();

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: userPrompt,
      },
    ],
    system: systemPrompt,
  });

  const processingTime = Date.now() - startTime;

  // Parse Claude's response
  const responseText =
    message.content[0].type === 'text' ? message.content[0].text : '';

  let parsed;
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  } catch (e) {
    console.error('JSON parse error:', e);
    parsed = {
      summary: responseText.substring(0, 200),
      key_insights: [],
      suggested_tags: [],
      sentiment: 'neutral',
      topics: [],
      related_context: '',
    };
  }

  return {
    ...parsed,
    model_used: 'claude-sonnet-4-5-20250929',
    tokens_used: message.usage.input_tokens + message.usage.output_tokens,
    processing_time_ms: processingTime,
  };
}
