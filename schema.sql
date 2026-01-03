-- ============================================
-- Covenant of Ash - Database Schema
-- Supabase (PostgreSQL) Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. PROFILES TABLE
-- Armazena dados básicos do jogador
-- ============================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    level INTEGER DEFAULT 1 NOT NULL,
    xp BIGINT DEFAULT 0 NOT NULL,
    current_sanity INTEGER DEFAULT 100 NOT NULL CHECK (current_sanity >= 0 AND current_sanity <= 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- ============================================
-- 2. PLAYER_STATS TABLE
-- Estatísticas do jogador (Strength, CriticalChance, etc.)
-- ============================================
CREATE TABLE player_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    strength INTEGER DEFAULT 10 NOT NULL CHECK (strength >= 0),
    critical_chance DECIMAL(5,2) DEFAULT 5.00 NOT NULL CHECK (critical_chance >= 0 AND critical_chance <= 100),
    health_max INTEGER DEFAULT 100 NOT NULL CHECK (health_max > 0),
    armor_rating INTEGER DEFAULT 0 NOT NULL CHECK (armor_rating >= 0),
    husk_power_level INTEGER DEFAULT 0 NOT NULL CHECK (husk_power_level >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- ============================================
-- 3. PLAYER_MEMORIES TABLE
-- Memórias específicas do jogador (mecânica central do jogo)
-- ============================================
CREATE TABLE player_memories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    memory_name VARCHAR(100) NOT NULL,
    memory_description TEXT,
    memory_lore TEXT, -- Texto narrativo que será perdido ao sacrificar
    memory_type VARCHAR(50) NOT NULL, -- 'family', 'love', 'war', 'peace', etc.
    is_sacrificed BOOLEAN DEFAULT FALSE NOT NULL,
    sacrifice_bonus_type VARCHAR(50), -- 'strength', 'critical_chance', 'health', etc.
    sacrifice_bonus_value DECIMAL(10,2), -- Valor do bônus concedido
    unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    sacrificed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT unique_memory_per_player UNIQUE(profile_id, memory_name)
);

-- ============================================
-- 4. INVENTORY TABLE
-- Itens que o jogador possui
-- ============================================
CREATE TABLE inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_name VARCHAR(100) NOT NULL,
    item_type VARCHAR(50) NOT NULL, -- 'weapon', 'armor', 'consumable', 'resource', 'memory_fragment'
    item_rarity VARCHAR(20) DEFAULT 'common' NOT NULL, -- 'common', 'uncommon', 'rare', 'epic', 'legendary'
    quantity INTEGER DEFAULT 1 NOT NULL CHECK (quantity > 0),
    item_data JSONB, -- Dados flexíveis do item (stats, descrição, etc.)
    equipped BOOLEAN DEFAULT FALSE NOT NULL,
    obtained_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- ============================================
-- 5. HUSK_UPGRADES TABLE
-- Árvore de habilidades/upgrades da armadura Husk
-- ============================================
CREATE TABLE husk_upgrades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    upgrade_name VARCHAR(100) NOT NULL,
    upgrade_tree VARCHAR(50) NOT NULL, -- 'berserker', 'defensive', 'utility', 'memory_efficiency'
    upgrade_level INTEGER DEFAULT 0 NOT NULL CHECK (upgrade_level >= 0),
    max_level INTEGER DEFAULT 5 NOT NULL CHECK (max_level > 0),
    cost_memories INTEGER DEFAULT 1 NOT NULL CHECK (cost_memories >= 0),
    cost_resources JSONB, -- Recursos adicionais necessários
    upgrade_effects JSONB, -- Efeitos do upgrade (buffs, habilidades desbloqueadas)
    unlocked BOOLEAN DEFAULT FALSE NOT NULL,
    unlocked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT unique_upgrade_per_player UNIQUE(profile_id, upgrade_name)
);

-- ============================================
-- 6. EPISODE_PROGRESS TABLE
-- Progresso do jogador nos episódios
-- ============================================
CREATE TABLE episode_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    episode_number INTEGER NOT NULL CHECK (episode_number > 0),
    episode_name VARCHAR(100) NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE NOT NULL,
    current_checkpoint VARCHAR(100), -- Nome do checkpoint atual
    checkpoints_completed TEXT[], -- Array de checkpoints completados
    achievements_unlocked TEXT[], -- Achievements do episódio
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    playtime_seconds INTEGER DEFAULT 0 NOT NULL CHECK (playtime_seconds >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT unique_episode_per_player UNIQUE(profile_id, episode_number)
);

-- ============================================
-- 7. GAME_SESSIONS TABLE
-- Para rastreamento e validação anti-cheat
-- ============================================
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    client_state_hash VARCHAR(64), -- Hash do estado do cliente para validação
    last_validated_state JSONB, -- Último estado validado pelo servidor
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- ============================================
-- 8. RESOURCES TABLE
-- Recursos do jogador (ouro, cinzas, fragmentos, etc.)
-- ============================================
CREATE TABLE resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    resource_type VARCHAR(50) NOT NULL, -- 'ash', 'obsidian_shard', 'memory_fragment', 'gold'
    quantity BIGINT DEFAULT 0 NOT NULL CHECK (quantity >= 0),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT unique_resource_per_player UNIQUE(profile_id, resource_type)
);

-- ============================================
-- 9. MEMORY_TEMPLATES TABLE
-- Templates de memórias disponíveis no jogo
-- ============================================
CREATE TABLE memory_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    memory_name VARCHAR(100) UNIQUE NOT NULL,
    memory_description TEXT NOT NULL,
    memory_lore TEXT NOT NULL,
    memory_type VARCHAR(50) NOT NULL,
    episode_unlock INTEGER, -- Episódio onde a memória é desbloqueada
    sacrifice_bonus_type VARCHAR(50) NOT NULL,
    sacrifice_bonus_value DECIMAL(10,2) NOT NULL,
    rarity VARCHAR(20) DEFAULT 'common' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- ============================================
-- INDEXES para performance
-- ============================================
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_player_memories_profile ON player_memories(profile_id);
CREATE INDEX idx_player_memories_sacrificed ON player_memories(profile_id, is_sacrificed);
CREATE INDEX idx_inventory_profile ON inventory(profile_id);
CREATE INDEX idx_inventory_equipped ON inventory(profile_id, equipped) WHERE equipped = TRUE;
CREATE INDEX idx_husk_upgrades_profile ON husk_upgrades(profile_id);
CREATE INDEX idx_episode_progress_profile ON episode_progress(profile_id);
CREATE INDEX idx_game_sessions_profile ON game_sessions(profile_id);
CREATE INDEX idx_game_sessions_token ON game_sessions(session_token);
CREATE INDEX idx_resources_profile ON resources(profile_id);

-- ============================================
-- TRIGGERS para updated_at automático
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_player_stats_updated_at BEFORE UPDATE ON player_stats
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_episode_progress_updated_at BEFORE UPDATE ON episode_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTIONS úteis
-- ============================================

-- Função para calcular XP necessário para próximo nível
CREATE OR REPLACE FUNCTION calculate_xp_for_level(level INTEGER)
RETURNS BIGINT AS $$
BEGIN
    RETURN (level * 1000)::BIGINT + ((level - 1) * 500)::BIGINT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Função para verificar se jogador pode subir de nível
CREATE OR REPLACE FUNCTION can_level_up(profile_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    current_level INTEGER;
    current_xp BIGINT;
    required_xp BIGINT;
BEGIN
    SELECT level, xp INTO current_level, current_xp
    FROM profiles WHERE id = profile_id;
    
    required_xp := calculate_xp_for_level(current_level + 1);
    
    RETURN current_xp >= required_xp;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SEED DATA: Memory Templates
-- Baseado na lore do jogo
-- ============================================
INSERT INTO memory_templates (memory_name, memory_description, memory_lore, memory_type, episode_unlock, sacrifice_bonus_type, sacrifice_bonus_value, rarity) VALUES
('Primeiro Beijo com Elara', 'O primeiro beijo que compartilhou com sua esposa sob as estrelas de Aethelgard.', 'Sob o céu cinzento de Aethelgard, Vorian encontrou um momento de paz. Elara sorriu, e pela primeira vez em anos, ele sentiu algo além da guerra. O beijo foi breve, mas foi o suficiente para lembrá-lo de que ainda havia beleza neste mundo.', 'love', 3, 'critical_chance', 5.00, 'rare'),
('O Sorriso de Miri', 'A primeira vez que sua filha sorriu para ele.', 'Miri tinha apenas seis meses quando sorriu pela primeira vez. Vorian estava exausto da guerra, mas aquele sorriso pequeno e puro apagou toda a fadiga. Era o que ele lutava para proteger.', 'family', 1, 'strength', 10.00, 'epic'),
('O Dia da Deserção', 'O momento em que Vorian decidiu abandonar sua vida como general.', 'Após executar mais uma ordem cruel do rei, Vorian olhou para suas mãos ensanguentadas e percebeu que não poderia mais. Ele jogou sua armadura de general em um rio e jurou nunca mais matar.', 'war', 1, 'strength', 15.00, 'legendary'),
('A Última Manhã em Paz', 'O último dia normal antes do ataque de Malakar.', 'Vorian acordou com o cheiro de pão fresco. Elara estava na cozinha, Miri brincava no jardim. Ele cortou lenha, pensando que finalmente tinha encontrado paz. Não sabia que era a última manhã.', 'peace', 1, 'health_max', 25.00, 'epic'),
('A Promessa de Proteção', 'A promessa que fez a Elara de proteger Miri.', 'Na noite em que Miri nasceu, Vorian prometeu a Elara que nunca deixaria nada acontecer à filha deles. Ele jurou sobre as cinzas de seus ancestrais. A promessa que não conseguiu cumprir.', 'family', 2, 'armor_rating', 5.00, 'rare');

