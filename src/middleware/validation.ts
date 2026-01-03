/**
 * Validation middleware for anti-cheat protection
 * 
 * This middleware validates client state to prevent cheating by:
 * 1. Comparing client state with server state
 * 2. Validating resource changes are within acceptable limits
 * 3. Checking for impossible stat values
 * 4. Verifying session integrity
 * 
 * @module middleware/validation
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { supabase } from '../config/supabase';

export interface ClientState {
  profile: {
    id: string;
    level: number;
    xp: number;
    current_sanity: number;
  };
  stats: {
    strength: number;
    critical_chance: number;
    health_max: number;
    armor_rating: number;
    husk_power_level: number;
  };
  resources: Record<string, number>;
  inventory?: any[];
  memories?: any[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Creates a hash of the client state for integrity checking
 */
export function hashClientState(state: ClientState): string {
  const stateString = JSON.stringify(state);
  return crypto.createHash('sha256').update(stateString).digest('hex');
}

/**
 * Validates that stat changes are within acceptable limits
 * Prevents players from editing JSON to have 9999 strength, etc.
 */
function validateStatChanges(
  oldStats: any,
  newStats: ClientState['stats']
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Maximum allowed stat values (configurable)
  const MAX_STATS = {
    strength: 1000,
    critical_chance: 100,
    health_max: 10000,
    armor_rating: 500,
    husk_power_level: 100
  };

  // Maximum allowed change per sync (prevents sudden jumps)
  const MAX_CHANGE_PER_SYNC = {
    strength: 50,
    critical_chance: 10,
    health_max: 500,
    armor_rating: 25,
    husk_power_level: 10
  };

  for (const [stat, newValue] of Object.entries(newStats)) {
    const maxValue = MAX_STATS[stat as keyof typeof MAX_STATS];
    const maxChange = MAX_CHANGE_PER_SYNC[stat as keyof typeof MAX_CHANGE_PER_SYNC];
    const oldValue = oldStats[stat] || 0;

    // Check absolute maximum
    if (newValue > maxValue) {
      errors.push(`${stat} exceeds maximum allowed value (${newValue} > ${maxValue})`);
    }

    // Check for negative values
    if (newValue < 0) {
      errors.push(`${stat} cannot be negative`);
    }

    // Check for suspiciously large changes
    const change = Math.abs(newValue - oldValue);
    if (change > maxChange) {
      warnings.push(`${stat} changed by ${change}, which exceeds normal limits (${maxChange})`);
      // This is a warning, not an error, as legitimate upgrades might cause large changes
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validates resource changes are reasonable
 */
function validateResourceChanges(
  oldResources: Record<string, number>,
  newResources: Record<string, number>
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Maximum allowed resource values
  const MAX_RESOURCES: Record<string, number> = {
    ash: 1000000,
    obsidian_shard: 50000,
    memory_fragment: 1000,
    gold: 10000000
  };

  // Maximum change per sync
  const MAX_CHANGE_PER_SYNC: Record<string, number> = {
    ash: 10000,
    obsidian_shard: 500,
    memory_fragment: 10,
    gold: 50000
  };

  for (const [resourceType, newValue] of Object.entries(newResources)) {
    const maxValue = MAX_RESOURCES[resourceType] || 1000000;
    const maxChange = MAX_CHANGE_PER_SYNC[resourceType] || 10000;
    const oldValue = oldResources[resourceType] || 0;

    if (newValue > maxValue) {
      errors.push(`${resourceType} exceeds maximum (${newValue} > ${maxValue})`);
    }

    if (newValue < 0) {
      errors.push(`${resourceType} cannot be negative`);
    }

    const change = newValue - oldValue;
    if (change > maxChange) {
      warnings.push(`${resourceType} increased by ${change}, which seems excessive`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validates level and XP progression
 */
function validateProgression(
  oldProfile: any,
  newProfile: ClientState['profile']
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Level cannot decrease
  if (newProfile.level < oldProfile.level) {
    errors.push('Level cannot decrease');
  }

  // Level cannot increase by more than 1 per sync
  if (newProfile.level > oldProfile.level + 1) {
    errors.push(`Level increased by ${newProfile.level - oldProfile.level}, which is impossible`);
  }

  // XP cannot decrease (unless level increased)
  const xpDecrease = oldProfile.xp - newProfile.xp;
  if (xpDecrease > 0 && newProfile.level === oldProfile.level) {
    errors.push('XP cannot decrease without leveling up');
  }

  // Sanity must be between 0 and 100
  if (newProfile.current_sanity < 0 || newProfile.current_sanity > 100) {
    errors.push('Sanity must be between 0 and 100');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Main validation middleware
 * Compares client state with server state and validates changes
 */
export async function validateClientState(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientState: ClientState = req.body.state;
    const userId = req.body.userId || clientState?.profile?.id;

    if (!userId || !clientState) {
      res.status(400).json({
        success: false,
        error: 'Missing userId or client state'
      });
      return;
    }

    // Get server state
    const { data: serverProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    const { data: serverStats } = await supabase
      .from('player_stats')
      .select('*')
      .eq('profile_id', userId)
      .single();

    const { data: serverResources } = await supabase
      .from('resources')
      .select('*')
      .eq('profile_id', userId);

    if (!serverProfile || !serverStats) {
      res.status(404).json({
        success: false,
        error: 'Player profile not found'
      });
      return;
    }

    // Convert server resources to object
    const serverResourcesObj: Record<string, number> = {};
    serverResources?.forEach(r => {
      serverResourcesObj[r.resource_type] = r.quantity;
    });

    // Validate stat changes
    const statsValidation = validateStatChanges(serverStats, clientState.stats);
    
    // Validate resource changes
    const resourcesValidation = validateResourceChanges(
      serverResourcesObj,
      clientState.resources
    );

    // Validate progression
    const progressionValidation = validateProgression(serverProfile, clientState.profile);

    // Combine all validation results
    const allErrors = [
      ...statsValidation.errors,
      ...resourcesValidation.errors,
      ...progressionValidation.errors
    ];

    const allWarnings = [
      ...statsValidation.warnings,
      ...resourcesValidation.warnings,
      ...progressionValidation.warnings
    ];

    // If there are critical errors, reject the sync
    if (allErrors.length > 0) {
      console.warn(`[ANTI-CHEAT] Validation failed for user ${userId}:`, allErrors);
      res.status(400).json({
        success: false,
        error: 'State validation failed',
        details: allErrors,
        warnings: allWarnings
      });
      return;
    }

    // Log warnings but allow sync to proceed
    if (allWarnings.length > 0) {
      console.warn(`[ANTI-CHEAT] Warnings for user ${userId}:`, allWarnings);
    }

    // Attach validation results to request for use in sync handler
    (req as any).validation = {
      serverProfile,
      serverStats,
      serverResources: serverResourcesObj,
      warnings: allWarnings
    };

    next();
  } catch (error: any) {
    console.error('[VALIDATION] Error:', error);
    res.status(500).json({
      success: false,
      error: 'Validation error',
      message: error.message
    });
  }
}

