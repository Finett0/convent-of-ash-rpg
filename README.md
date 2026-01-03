# Covenant of Ash - Backend API

Backend API para o RPG Dark Fantasy **Covenant of Ash**, desenvolvido com Node.js, TypeScript e Supabase (PostgreSQL).

## 🎮 Sobre o Jogo

Covenant of Ash é um RPG Dark Fantasy onde o jogador controla **Vorian**, um ex-general que perdeu sua família para os Arcontes. A mecânica central do jogo é o **sistema de sacrifício de memórias**: o jogador pode sacrificar memórias preciosas para ganhar poder através da Armadura Husk, mas perde acesso à narrativa dessas memórias.

## 🏗️ Arquitetura

- **Runtime**: Node.js + TypeScript
- **Database**: Supabase (PostgreSQL)
- **Framework**: Express.js
- **Validação**: Zod + Custom middleware anti-cheat

## 📋 Estrutura do Projeto

```
convent-of-ash-rpg/
├── src/
│   ├── config/
│   │   └── supabase.ts          # Cliente Supabase e helpers
│   ├── middleware/
│   │   └── validation.ts        # Validação anti-cheat
│   ├── routes/
│   │   └── api.ts               # Endpoints da API
│   ├── services/
│   │   └── memoryService.ts     # Lógica de negócio (sacrifício)
│   ├── types/
│   │   └── database.ts          # Tipos TypeScript
│   └── index.ts                 # Entry point
├── schema.sql                   # Schema do banco de dados
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 Setup

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

Copie `.env.example` para `.env` e preencha:

```bash
cp .env.example .env
```

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
PORT=3000
NODE_ENV=development
```

### 3. Executar Schema SQL

Execute o arquivo `schema.sql` no Supabase SQL Editor para criar todas as tabelas.

### 4. Executar o Servidor

**Desenvolvimento:**
```bash
npm run dev
```

**Produção:**
```bash
npm run build
npm start
```

## 📡 Endpoints da API

### Base URL
```
http://localhost:3000/api
```

### POST /api/sacrifice
Sacrifica uma memória para ganhar poder.

**Request:**
```json
{
  "userId": "uuid-do-jogador",
  "memoryId": "uuid-da-memoria"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Memory 'Primeiro Beijo com Elara' has been sacrificed...",
  "stats": {
    "strength": 25,
    "critical_chance": 10.00,
    ...
  },
  "sacrificedMemory": {
    "id": "...",
    "memory_name": "Primeiro Beijo com Elara",
    "is_sacrificed": true
  }
}
```

### POST /api/sync
Sincroniza o estado do cliente com o servidor. Inclui validação anti-cheat.

**Request:**
```json
{
  "userId": "uuid-do-jogador",
  "state": {
    "profile": {
      "id": "...",
      "level": 5,
      "xp": 5000,
      "current_sanity": 75
    },
    "stats": {
      "strength": 50,
      "critical_chance": 15.00,
      "health_max": 200,
      "armor_rating": 10,
      "husk_power_level": 2
    },
    "resources": {
      "ash": 1000,
      "gold": 5000,
      "memory_fragment": 5
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "State synchronized successfully",
  "serverState": {
    "profile": {...},
    "stats": {...}
  },
  "warnings": []
}
```

### GET /api/profile/:userId
Retorna o perfil e estatísticas do jogador.

**Response:**
```json
{
  "success": true,
  "profile": {
    "id": "...",
    "username": "Vorian",
    "level": 5,
    "xp": 5000,
    "current_sanity": 75
  },
  "stats": {
    "strength": 50,
    "critical_chance": 15.00,
    ...
  }
}
```

### GET /api/memories/:userId
Retorna as memórias do jogador.

**Query Params:**
- `includeSacrificed` (boolean): Incluir memórias sacrificadas (default: false)

**Response:**
```json
{
  "success": true,
  "memories": [
    {
      "id": "...",
      "memory_name": "O Sorriso de Miri",
      "memory_description": "...",
      "memory_lore": "...",
      "is_sacrificed": false,
      ...
    }
  ],
  "count": 3
}
```

### GET /api/inventory/:userId
Retorna o inventário do jogador.

### GET /api/episode-progress/:userId
Retorna o progresso do jogador nos episódios.

## 🛡️ Sistema Anti-Cheat

O middleware de validação (`src/middleware/validation.ts`) protege contra:

1. **Valores Impossíveis**: Stats acima do máximo permitido
2. **Mudanças Suspeitas**: Aumentos muito grandes em um único sync
3. **Regressão Ilegal**: Level/XP não podem diminuir
4. **Valores Negativos**: Recursos e stats não podem ser negativos

### Limites Configuráveis

```typescript
const MAX_STATS = {
  strength: 1000,
  critical_chance: 100,
  health_max: 10000,
  armor_rating: 500,
  husk_power_level: 100
};

const MAX_CHANGE_PER_SYNC = {
  strength: 50,
  critical_chance: 10,
  health_max: 500,
  armor_rating: 25,
  husk_power_level: 10
};
```

## 🧠 Sistema de Memórias

### Como Funciona

1. **Desbloqueio**: Memórias são desbloqueadas durante o jogo (baseadas em `memory_templates`)
2. **Sacrifício**: O jogador pode sacrificar uma memória para ganhar poder
3. **Consequência**: A memória é marcada como `is_sacrificed = true` e o jogador perde acesso à `memory_lore`
4. **Bônus**: O jogador ganha stats baseados no `sacrifice_bonus_type` e `sacrifice_bonus_value`

### Tipos de Bônus

- `strength`: Aumenta força
- `critical_chance`: Aumenta chance crítica (%)
- `health_max`: Aumenta vida máxima
- `armor_rating`: Aumenta defesa
- `husk_power_level`: Aumenta nível de poder da Husk

## 📊 Schema do Banco de Dados

### Tabelas Principais

- **profiles**: Dados básicos do jogador
- **player_stats**: Estatísticas (strength, critical_chance, etc.)
- **player_memories**: Memórias do jogador (mecânica central)
- **inventory**: Itens do jogador
- **husk_upgrades**: Árvore de upgrades da armadura
- **episode_progress**: Progresso nos episódios
- **resources**: Recursos do jogador (ash, gold, etc.)
- **memory_templates**: Templates de memórias disponíveis

Veja `schema.sql` para detalhes completos.

## 🧪 Desenvolvimento

### Scripts Disponíveis

```bash
npm run dev          # Desenvolvimento com hot-reload
npm run build        # Compilar TypeScript
npm run start        # Executar versão compilada
npm run type-check   # Verificar tipos sem compilar
npm run lint         # Linter
```

### Estrutura de Código

- **Services**: Lógica de negócio (ex: `memoryService.ts`)
- **Routes**: Endpoints da API (ex: `api.ts`)
- **Middleware**: Validação e autenticação (ex: `validation.ts`)
- **Types**: Definições TypeScript (ex: `database.ts`)
- **Config**: Configurações (ex: `supabase.ts`)

## 📝 Notas para Desenvolvedores Unity/Unreal

### Integração com Cliente

1. **Autenticação**: Implemente autenticação JWT no cliente
2. **Sync**: Chame `/api/sync` periodicamente (ex: a cada 30 segundos)
3. **Sacrifício**: Chame `/api/sacrifice` quando o jogador escolher sacrificar uma memória
4. **Estado Local**: Mantenha estado local e sincronize com servidor

### Exemplo de Uso (Unity C#)

```csharp
// Sacrificar memória
public async Task<SacrificeResult> SacrificeMemory(string userId, string memoryId)
{
    var request = new { userId, memoryId };
    var response = await httpClient.PostAsJsonAsync("/api/sacrifice", request);
    return await response.Content.ReadFromJsonAsync<SacrificeResult>();
}

// Sincronizar estado
public async Task<SyncResult> SyncState(string userId, ClientState state)
{
    var request = new { userId, state };
    var response = await httpClient.PostAsJsonAsync("/api/sync", request);
    return await response.Content.ReadFromJsonAsync<SyncResult>();
}
```

## 🔒 Segurança

- ✅ Validação de estado do cliente
- ✅ Limites de stats e recursos
- ✅ Prevenção de regressão ilegal
- ✅ Credenciais protegidas via variáveis de ambiente
- ✅ `.env` ignorado pelo Git (não será commitado)
- ⚠️ **TODO**: Implementar autenticação JWT
- ⚠️ **TODO**: Implementar rate limiting
- ⚠️ **TODO**: Implementar logging de ações suspeitas

### ⚠️ Importante: Repositório Público

Este código é **seguro para commit em repositório público** porque:

- ✅ **Nenhuma credencial está hardcoded** - todas usam `process.env`
- ✅ **Arquivo `.env` está no `.gitignore`** - suas credenciais nunca serão commitadas
- ✅ **Apenas código de exemplo/estudo** - não contém dados sensíveis de produção

**Antes de fazer commit, certifique-se de:**
1. Nunca commitar o arquivo `.env` (já está no `.gitignore`)
2. Nunca commitar credenciais reais em comentários ou código
3. Use o arquivo `.env.example` como template (crie manualmente se necessário)

## 📚 Referências

- [Supabase Documentation](https://supabase.com/docs)
- [Express.js Documentation](https://expressjs.com/)
- [TypeScript Documentation](https://www.typescriptlang.org/)

## 📄 Licença

ISC

---

**Desenvolvido para Covenant of Ash - Dark Fantasy RPG**

