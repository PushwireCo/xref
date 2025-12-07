import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Item, SourceType } from '@/lib/types';

export function useItems() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('items')
        .select(
          `
          *,
          agent_outputs (*),
          item_tags (
            tags (*)
          )
        `
        )
        .eq('user_id', user.id)
        .order('captured_at', { ascending: false });

      if (fetchError) throw fetchError;
      setItems((data as Item[]) || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch items');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchItems();

    if (!user) return;

    // Set up realtime subscription for item changes
    const channel = supabase
      .channel('items-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'items',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            // Refetch to get full relations
            fetchItems();
          } else if (payload.eventType === 'UPDATE') {
            setItems((prev) =>
              prev.map((item) =>
                item.id === payload.new.id
                  ? { ...item, ...(payload.new as Partial<Item>) }
                  : item
              )
            );
            // Refetch if processing completed to get agent_outputs
            if ((payload.new as Item).processing_status === 'completed') {
              fetchItems();
            }
          } else if (payload.eventType === 'DELETE') {
            setItems((prev) =>
              prev.filter((item) => item.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchItems]);

  const captureItem = useCallback(
    async (
      sourceType: SourceType,
      originalUrl: string | null,
      userNote: string | null
    ) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error: insertError } = await supabase
        .from('items')
        .insert({
          user_id: user.id,
          source_type: sourceType,
          original_url: originalUrl,
          user_note: userNote,
          processing_status: 'pending',
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return data as Item;
    },
    [user]
  );

  const deleteItem = useCallback(async (itemId: string) => {
    const { error: deleteError } = await supabase
      .from('items')
      .delete()
      .eq('id', itemId);

    if (deleteError) throw deleteError;
  }, []);

  const updateItemNote = useCallback(
    async (itemId: string, note: string) => {
      const { error: updateError } = await supabase
        .from('items')
        .update({ user_note: note })
        .eq('id', itemId);

      if (updateError) throw updateError;
    },
    []
  );

  return {
    items,
    loading,
    error,
    refetch: fetchItems,
    captureItem,
    deleteItem,
    updateItemNote,
  };
}

export function useItem(itemId: string) {
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItem = useCallback(async () => {
    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('items')
        .select(
          `
          *,
          agent_outputs (*),
          item_tags (
            tags (*)
          )
        `
        )
        .eq('id', itemId)
        .single();

      if (fetchError) throw fetchError;
      setItem(data as Item);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch item');
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    fetchItem();

    // Subscribe to changes for this specific item
    const channel = supabase
      .channel(`item-${itemId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'items',
          filter: `id=eq.${itemId}`,
        },
        () => {
          fetchItem();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [itemId, fetchItem]);

  return { item, loading, error, refetch: fetchItem };
}
