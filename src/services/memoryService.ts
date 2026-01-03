/**
 * Memory Service - Core business logic for memory sacrifice mechanic
 * 
 * This service handles the central mechanic of Covenant of Ash:
 * Players can sacrifice memories to gain power, but lose access to the lore.
 * 
 * @module services/memoryService
 */

import { supabase, db } from '../config/supabase';
import { PlayerMemory, PlayerStats, SacrificeBonusType } from '../types/database';

export interface SacrificeResult {
  success: boolean;
  message: string;
  newStats?: PlayerStats;
  sacrificedMemory?: PlayerMemory;
  error?: string;
}

/**
 * Sacrifices a memory to gain power
 * 
 * This is the core mechanic of Covenant of Ash. When a player sacrifices a memory:
 * 1. The memory is marked as sacrificed (is_sacrificed = true)
 * 2. The player gains a stat bonus based on the memory's sacrifice_bonus_type
 * 3. The player loses access to the memory_lore (narratively, they forget it)
 * 
 * @param userId - The profile ID of the player
 * @param memoryId - The ID of the memory to sacrifice
 * @returns Promise with the result of the sacrifice operation
 * 
 * @example
 * ```typescript
 * const result = await sacrificeMemory('user-123', 'memory-456');
 * if (result.success) {
 *   console.log(`New strength: ${result.newStats?.strength}`);
 * }
 * ```
 */
export async function sacrificeMemory(
  userId: string,
  memoryId: string
): Promise<SacrificeResult> {
  try {
    // Step 1: Verify memory exists and belongs to user
    const memory = await db.getMemory(memoryId);
    
    if (!memory) {
      return {
        success: false,
        message: 'Memory not found',
        error: 'MEMORY_NOT_FOUND'
      };
    }

    if (memory.profile_id !== userId) {
      return {
        success: false,
        message: 'Memory does not belong to this player',
        error: 'UNAUTHORIZED'
      };
    }

    // Step 2: Check if memory is already sacrificed
    if (memory.is_sacrificed) {
      return {
        success: false,
        message: 'This memory has already been sacrificed. The Husk has already consumed it.',
        error: 'ALREADY_SACRIFICED'
      };
    }

    // Step 3: Get current player stats
    const currentStats = await db.getPlayerStats(userId);
    
    if (!currentStats) {
      return {
        success: false,
        message: 'Player stats not found',
        error: 'STATS_NOT_FOUND'
      };
    }

    // Step 4: Calculate new stats based on sacrifice bonus
    const bonusType = memory.sacrifice_bonus_type as SacrificeBonusType;
    const bonusValue = memory.sacrifice_bonus_value || 0;

    if (!bonusType || bonusValue <= 0) {
      return {
        success: false,
        message: 'Memory has no valid sacrifice bonus',
        error: 'INVALID_BONUS'
      };
    }

    // Step 5: Update stats based on bonus type
    const statsUpdate: Partial<PlayerStats> = {
      updated_at: new Date().toISOString()
    };

    switch (bonusType) {
      case 'strength':
        statsUpdate.strength = currentStats.strength + bonusValue;
        break;
      case 'critical_chance':
        // Cap critical chance at 100%
        statsUpdate.critical_chance = Math.min(100, currentStats.critical_chance + bonusValue);
        break;
      case 'health_max':
        statsUpdate.health_max = currentStats.health_max + bonusValue;
        break;
      case 'armor_rating':
        statsUpdate.armor_rating = currentStats.armor_rating + bonusValue;
        break;
      case 'husk_power_level':
        statsUpdate.husk_power_level = currentStats.husk_power_level + bonusValue;
        break;
      default:
        return {
          success: false,
          message: `Unknown bonus type: ${bonusType}`,
          error: 'INVALID_BONUS_TYPE'
        };
    }

    // Step 6: Perform database transaction (update memory and stats)
    const { data: updatedMemory, error: memoryError } = await supabase
      .from('player_memories')
      .update({
        is_sacrificed: true,
        sacrificed_at: new Date().toISOString()
      })
      .eq('id', memoryId)
      .select()
      .single();

    if (memoryError) {
      return {
        success: false,
        message: 'Failed to update memory',
        error: memoryError.message
      };
    }

    const { data: updatedStats, error: statsError } = await supabase
      .from('player_stats')
      .update(statsUpdate)
      .eq('profile_id', userId)
      .select()
      .single();

    if (statsError) {
      // Rollback memory update if stats update fails
      await supabase
        .from('player_memories')
        .update({
          is_sacrificed: false,
          sacrificed_at: null
        })
        .eq('id', memoryId);

      return {
        success: false,
        message: 'Failed to update player stats',
        error: statsError.message
      };
    }

    // Step 7: Return success result
    return {
      success: true,
      message: `Memory "${memory.memory_name}" has been sacrificed. The Husk grows stronger, but the memory fades...`,
      newStats: updatedStats,
      sacrificedMemory: updatedMemory
    };

  } catch (error: any) {
    return {
      success: false,
      message: 'An unexpected error occurred during sacrifice',
      error: error.message || 'UNKNOWN_ERROR'
    };
  }
}

/**
 * Gets all available (non-sacrificed) memories for a player
 * 
 * @param userId - The profile ID of the player
 * @returns Promise with array of available memories
 */
export async function getAvailableMemories(userId: string): Promise<PlayerMemory[]> {
  return await db.getPlayerMemories(userId, false);
}

/**
 * Gets all memories (including sacrificed) for a player
 * Useful for displaying memory history
 * 
 * @param userId - The profile ID of the player
 * @returns Promise with array of all memories
 */
export async function getAllMemories(userId: string): Promise<PlayerMemory[]> {
  return await db.getPlayerMemories(userId, true);
}

/**
 * Unlocks a new memory for a player based on a memory template
 * 
 * @param userId - The profile ID of the player
 * @param templateId - The ID of the memory template to unlock
 * @returns Promise with the newly created memory
 */
export async function unlockMemory(
  userId: string,
  templateId: string
): Promise<PlayerMemory> {
  // Get template
  const { data: template, error: templateError } = await supabase
    .from('memory_templates')
    .select('*')
    .eq('id', templateId)
    .single();

  if (templateError || !template) {
    throw new Error('Memory template not found');
  }

  // Check if player already has this memory
  const { data: existing } = await supabase
    .from('player_memories')
    .select('id')
    .eq('profile_id', userId)
    .eq('memory_name', template.memory_name)
    .single();

  if (existing) {
    throw new Error('Memory already unlocked');
  }

  // Create new memory for player
  const { data: newMemory, error: createError } = await supabase
    .from('player_memories')
    .insert({
      profile_id: userId,
      memory_name: template.memory_name,
      memory_description: template.memory_description,
      memory_lore: template.memory_lore,
      memory_type: template.memory_type,
      sacrifice_bonus_type: template.sacrifice_bonus_type,
      sacrifice_bonus_value: template.sacrifice_bonus_value
    })
    .select()
    .single();

  if (createError || !newMemory) {
    throw new Error('Failed to unlock memory');
  }

  return newMemory;
}

