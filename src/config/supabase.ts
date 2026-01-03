/**
 * Supabase client configuration
 * Uses service role key for backend operations
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env file');
}

/**
 * Supabase client with service role key
 * This client bypasses Row Level Security (RLS) for backend operations
 * Use with caution - only for server-side operations
 */
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

/**
 * Database helper functions
 */
export const db = {
  /**
   * Get a profile by ID
   */
  async getProfile(profileId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .single();
    
    if (error) throw error;
    return data;
  },

  /**
   * Get player stats by profile ID
   */
  async getPlayerStats(profileId: string) {
    const { data, error } = await supabase
      .from('player_stats')
      .select('*')
      .eq('profile_id', profileId)
      .single();
    
    if (error) throw error;
    return data;
  },

  /**
   * Get all memories for a player
   */
  async getPlayerMemories(profileId: string, includeSacrificed: boolean = true) {
    let query = supabase
      .from('player_memories')
      .select('*')
      .eq('profile_id', profileId);
    
    if (!includeSacrificed) {
      query = query.eq('is_sacrificed', false);
    }
    
    const { data, error } = await query.order('unlocked_at', { ascending: true });
    
    if (error) throw error;
    return data;
  },

  /**
   * Get a specific memory by ID
   */
  async getMemory(memoryId: string) {
    const { data, error } = await supabase
      .from('player_memories')
      .select('*')
      .eq('id', memoryId)
      .single();
    
    if (error) throw error;
    return data;
  }
};

