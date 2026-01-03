/**
 * TypeScript types for Covenant of Ash database schema
 * Auto-generated types based on Supabase schema
 */

export interface Profile {
  id: string;
  username: string;
  level: number;
  xp: number;
  current_sanity: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerStats {
  id: string;
  profile_id: string;
  strength: number;
  critical_chance: number;
  health_max: number;
  armor_rating: number;
  husk_power_level: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerMemory {
  id: string;
  profile_id: string;
  memory_name: string;
  memory_description: string | null;
  memory_lore: string | null;
  memory_type: string;
  is_sacrificed: boolean;
  sacrifice_bonus_type: string | null;
  sacrifice_bonus_value: number | null;
  unlocked_at: string;
  sacrificed_at: string | null;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  profile_id: string;
  item_name: string;
  item_type: string;
  item_rarity: string;
  quantity: number;
  item_data: Record<string, any> | null;
  equipped: boolean;
  obtained_at: string;
  created_at: string;
}

export interface HuskUpgrade {
  id: string;
  profile_id: string;
  upgrade_name: string;
  upgrade_tree: string;
  upgrade_level: number;
  max_level: number;
  cost_memories: number;
  cost_resources: Record<string, any> | null;
  upgrade_effects: Record<string, any> | null;
  unlocked: boolean;
  unlocked_at: string | null;
  created_at: string;
}

export interface EpisodeProgress {
  id: string;
  profile_id: string;
  episode_number: number;
  episode_name: string;
  is_completed: boolean;
  current_checkpoint: string | null;
  checkpoints_completed: string[];
  achievements_unlocked: string[];
  started_at: string | null;
  completed_at: string | null;
  playtime_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  profile_id: string;
  resource_type: string;
  quantity: number;
  updated_at: string;
}

export interface MemoryTemplate {
  id: string;
  memory_name: string;
  memory_description: string;
  memory_lore: string;
  memory_type: string;
  episode_unlock: number | null;
  sacrifice_bonus_type: string;
  sacrifice_bonus_value: number;
  rarity: string;
  created_at: string;
}

export type SacrificeBonusType = 'strength' | 'critical_chance' | 'health_max' | 'armor_rating' | 'husk_power_level';

