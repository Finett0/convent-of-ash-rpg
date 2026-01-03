/**
 * API Routes for Covenant of Ash
 * 
 * Endpoints:
 * - POST /api/sacrifice - Sacrifice a memory for power
 * - POST /api/sync - Sync client state with server (with anti-cheat validation)
 * - GET /api/profile/:userId - Get player profile
 * - GET /api/memories/:userId - Get player memories
 * - GET /api/inventory/:userId - Get player inventory
 * 
 * @module routes/api
 */

import { Router, Request, Response } from 'express';
import { sacrificeMemory, getAvailableMemories, getAllMemories } from '../services/memoryService';
import { validateClientState } from '../middleware/validation';
import { supabase } from '../config/supabase';

const router = Router();

/**
 * POST /api/sacrifice
 * Sacrifice a memory to gain power
 * 
 * Body: { userId: string, memoryId: string }
 */
router.post('/sacrifice', async (req: Request, res: Response) => {
  try {
    const { userId, memoryId } = req.body;

    if (!userId || !memoryId) {
      return res.status(400).json({
        success: false,
        error: 'Missing userId or memoryId'
      });
    }

    const result = await sacrificeMemory(userId, memoryId);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        stats: result.newStats,
        sacrificedMemory: {
          id: result.sacrificedMemory?.id,
          memory_name: result.sacrificedMemory?.memory_name,
          is_sacrificed: true
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        message: result.message
      });
    }
  } catch (error: any) {
    console.error('[API] Sacrifice error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * POST /api/sync
 * Sync client state with server state
 * Includes anti-cheat validation middleware
 * 
 * Body: { userId: string, state: ClientState }
 */
router.post('/sync', validateClientState, async (req: Request, res: Response) => {
  try {
    const clientState = req.body.state;
    const userId = req.body.userId || clientState.profile.id;
    const validation = (req as any).validation;

    if (!userId || !clientState) {
      return res.status(400).json({
        success: false,
        error: 'Missing userId or state'
      });
    }

    // Update profile
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        level: clientState.profile.level,
        xp: clientState.profile.xp,
        current_sanity: clientState.profile.current_sanity,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (profileError) {
      throw profileError;
    }

    // Update stats
    const { error: statsError } = await supabase
      .from('player_stats')
      .update({
        strength: clientState.stats.strength,
        critical_chance: clientState.stats.critical_chance,
        health_max: clientState.stats.health_max,
        armor_rating: clientState.stats.armor_rating,
        husk_power_level: clientState.stats.husk_power_level,
        updated_at: new Date().toISOString()
      })
      .eq('profile_id', userId);

    if (statsError) {
      throw statsError;
    }

    // Update resources
    if (clientState.resources) {
      for (const [resourceType, quantity] of Object.entries(clientState.resources)) {
        await supabase
          .from('resources')
          .upsert({
            profile_id: userId,
            resource_type: resourceType,
            quantity: quantity,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'profile_id,resource_type'
          });
      }
    }

    // Get updated server state to return
    const { data: updatedProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    const { data: updatedStats } = await supabase
      .from('player_stats')
      .select('*')
      .eq('profile_id', userId)
      .single();

    res.json({
      success: true,
      message: 'State synchronized successfully',
      serverState: {
        profile: updatedProfile,
        stats: updatedStats
      },
      warnings: validation.warnings || []
    });
  } catch (error: any) {
    console.error('[API] Sync error:', error);
    res.status(500).json({
      success: false,
      error: 'Sync failed',
      message: error.message
    });
  }
});

/**
 * GET /api/profile/:userId
 * Get player profile and stats
 */
router.get('/profile/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({
        success: false,
        error: 'Profile not found'
      });
    }

    const { data: stats, error: statsError } = await supabase
      .from('player_stats')
      .select('*')
      .eq('profile_id', userId)
      .single();

    if (statsError) {
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch stats'
      });
    }

    res.json({
      success: true,
      profile,
      stats
    });
  } catch (error: any) {
    console.error('[API] Profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * GET /api/memories/:userId
 * Get player memories
 * Query params: includeSacrificed (boolean, default: false)
 */
router.get('/memories/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const includeSacrificed = req.query.includeSacrificed === 'true';

    const memories = includeSacrificed 
      ? await getAllMemories(userId)
      : await getAvailableMemories(userId);

    res.json({
      success: true,
      memories,
      count: memories.length
    });
  } catch (error: any) {
    console.error('[API] Memories error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * GET /api/inventory/:userId
 * Get player inventory
 */
router.get('/inventory/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data: inventory, error } = await supabase
      .from('inventory')
      .select('*')
      .eq('profile_id', userId)
      .order('obtained_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      inventory: inventory || [],
      count: inventory?.length || 0
    });
  } catch (error: any) {
    console.error('[API] Inventory error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * GET /api/episode-progress/:userId
 * Get player episode progress
 */
router.get('/episode-progress/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data: progress, error } = await supabase
      .from('episode_progress')
      .select('*')
      .eq('profile_id', userId)
      .order('episode_number', { ascending: true });

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      progress: progress || [],
      count: progress?.length || 0
    });
  } catch (error: any) {
    console.error('[API] Episode progress error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

export default router;

