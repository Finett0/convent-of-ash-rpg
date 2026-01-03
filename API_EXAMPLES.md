# Exemplos de Uso da API

Este documento contém exemplos práticos de como usar a API do Covenant of Ash.

## 🔐 Autenticação

**Nota**: Atualmente a API não possui autenticação JWT implementada. Em produção, você deve adicionar autenticação antes de usar.

## 📝 Exemplos com cURL

### 1. Sacrificar uma Memória

```bash
curl -X POST http://localhost:3000/api/sacrifice \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "memoryId": "660e8400-e29b-41d4-a716-446655440001"
  }'
```

**Resposta de Sucesso:**
```json
{
  "success": true,
  "message": "Memory 'Primeiro Beijo com Elara' has been sacrificed. The Husk grows stronger, but the memory fades...",
  "stats": {
    "id": "...",
    "profile_id": "550e8400-e29b-41d4-a716-446655440000",
    "strength": 25,
    "critical_chance": 10.00,
    "health_max": 100,
    "armor_rating": 0,
    "husk_power_level": 0
  },
  "sacrificedMemory": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "memory_name": "Primeiro Beijo com Elara",
    "is_sacrificed": true
  }
}
```

**Resposta de Erro (memória já sacrificada):**
```json
{
  "success": false,
  "error": "ALREADY_SACRIFICED",
  "message": "This memory has already been sacrificed. The Husk has already consumed it."
}
```

### 2. Sincronizar Estado do Cliente

```bash
curl -X POST http://localhost:3000/api/sync \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "state": {
      "profile": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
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
        "memory_fragment": 5,
        "obsidian_shard": 10
      }
    }
  }'
```

**Resposta:**
```json
{
  "success": true,
  "message": "State synchronized successfully",
  "serverState": {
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
  },
  "warnings": []
}
```

**Resposta de Erro (validação falhou):**
```json
{
  "success": false,
  "error": "State validation failed",
  "details": [
    "strength exceeds maximum allowed value (2000 > 1000)",
    "Level increased by 5, which is impossible"
  ],
  "warnings": []
}
```

### 3. Obter Perfil do Jogador

```bash
curl http://localhost:3000/api/profile/550e8400-e29b-41d4-a716-446655440000
```

**Resposta:**
```json
{
  "success": true,
  "profile": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "Vorian",
    "level": 5,
    "xp": 5000,
    "current_sanity": 75,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T12:00:00Z"
  },
  "stats": {
    "id": "...",
    "profile_id": "550e8400-e29b-41d4-a716-446655440000",
    "strength": 50,
    "critical_chance": 15.00,
    "health_max": 200,
    "armor_rating": 10,
    "husk_power_level": 2
  }
}
```

### 4. Obter Memórias do Jogador

**Apenas memórias disponíveis (não sacrificadas):**
```bash
curl http://localhost:3000/api/memories/550e8400-e29b-41d4-a716-446655440000
```

**Todas as memórias (incluindo sacrificadas):**
```bash
curl "http://localhost:3000/api/memories/550e8400-e29b-41d4-a716-446655440000?includeSacrificed=true"
```

**Resposta:**
```json
{
  "success": true,
  "memories": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "profile_id": "550e8400-e29b-41d4-a716-446655440000",
      "memory_name": "O Sorriso de Miri",
      "memory_description": "A primeira vez que sua filha sorriu para ele.",
      "memory_lore": "Miri tinha apenas seis meses quando sorriu pela primeira vez...",
      "memory_type": "family",
      "is_sacrificed": false,
      "sacrifice_bonus_type": "strength",
      "sacrifice_bonus_value": 10.00,
      "unlocked_at": "2024-01-01T00:00:00Z",
      "sacrificed_at": null,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "count": 1
}
```

### 5. Obter Inventário

```bash
curl http://localhost:3000/api/inventory/550e8400-e29b-41d4-a716-446655440000
```

### 6. Obter Progresso nos Episódios

```bash
curl http://localhost:3000/api/episode-progress/550e8400-e29b-41d4-a716-446655440000
```

## 💻 Exemplos com JavaScript/TypeScript

### Cliente HTTP Simples

```typescript
const API_BASE = 'http://localhost:3000/api';

// Sacrificar memória
async function sacrificeMemory(userId: string, memoryId: string) {
  const response = await fetch(`${API_BASE}/sacrifice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, memoryId })
  });
  
  return await response.json();
}

// Sincronizar estado
async function syncState(userId: string, state: ClientState) {
  const response = await fetch(`${API_BASE}/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, state })
  });
  
  return await response.json();
}

// Obter perfil
async function getProfile(userId: string) {
  const response = await fetch(`${API_BASE}/profile/${userId}`);
  return await response.json();
}

// Obter memórias
async function getMemories(userId: string, includeSacrificed = false) {
  const url = `${API_BASE}/memories/${userId}?includeSacrificed=${includeSacrificed}`;
  const response = await fetch(url);
  return await response.json();
}

// Uso
const userId = '550e8400-e29b-41d4-a716-446655440000';

// Sacrificar memória
const sacrificeResult = await sacrificeMemory(userId, 'memory-id-123');
if (sacrificeResult.success) {
  console.log('Memória sacrificada! Novo strength:', sacrificeResult.stats.strength);
}

// Obter memórias disponíveis
const memories = await getMemories(userId);
console.log(`Você tem ${memories.count} memórias disponíveis para sacrificar`);
```

## 🎮 Exemplo de Fluxo Completo (Unity C#)

```csharp
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;
using System.Collections;

public class CovenantOfAshAPI : MonoBehaviour
{
    private const string API_BASE = "http://localhost:3000/api";
    
    [System.Serializable]
    public class SacrificeRequest
    {
        public string userId;
        public string memoryId;
    }
    
    [System.Serializable]
    public class SacrificeResponse
    {
        public bool success;
        public string message;
        public PlayerStats stats;
        public SacrificedMemory sacrificedMemory;
    }
    
    [System.Serializable]
    public class PlayerStats
    {
        public int strength;
        public float critical_chance;
        public int health_max;
        public int armor_rating;
        public int husk_power_level;
    }
    
    [System.Serializable]
    public class SacrificedMemory
    {
        public string id;
        public string memory_name;
        public bool is_sacrificed;
    }
    
    public IEnumerator SacrificeMemory(string userId, string memoryId, Action<SacrificeResponse> callback)
    {
        var request = new SacrificeRequest
        {
            userId = userId,
            memoryId = memoryId
        };
        
        string json = JsonUtility.ToJson(request);
        byte[] bodyRaw = System.Text.Encoding.UTF8.GetBytes(json);
        
        using (UnityWebRequest www = new UnityWebRequest($"{API_BASE}/sacrifice", "POST"))
        {
            www.uploadHandler = new UploadHandlerRaw(bodyRaw);
            www.downloadHandler = new DownloadHandlerBuffer();
            www.SetRequestHeader("Content-Type", "application/json");
            
            yield return www.SendWebRequest();
            
            if (www.result == UnityWebRequest.Result.Success)
            {
                var response = JsonUtility.FromJson<SacrificeResponse>(www.downloadHandler.text);
                callback?.Invoke(response);
            }
            else
            {
                Debug.LogError($"Error: {www.error}");
                callback?.Invoke(null);
            }
        }
    }
    
    // Uso no jogo
    void OnSacrificeButtonClicked(string memoryId)
    {
        string userId = PlayerPrefs.GetString("UserId");
        StartCoroutine(SacrificeMemory(userId, memoryId, (response) =>
        {
            if (response != null && response.success)
            {
                Debug.Log($"Memória sacrificada! Novo strength: {response.stats.strength}");
                // Atualizar UI, stats do jogador, etc.
            }
        }));
    }
}
```

## 🔄 Fluxo de Sincronização Recomendado

1. **No início da sessão**: Carregar estado do servidor (`GET /api/profile/:userId`)
2. **Durante o jogo**: Manter estado local
3. **Periodicamente** (ex: a cada 30 segundos): Sincronizar com servidor (`POST /api/sync`)
4. **Ao fechar o jogo**: Última sincronização antes de sair
5. **Ao sacrificar memória**: Chamar `/api/sacrifice` e atualizar estado local

## ⚠️ Tratamento de Erros

Sempre verifique o campo `success` na resposta:

```typescript
const result = await sacrificeMemory(userId, memoryId);

if (!result.success) {
  switch (result.error) {
    case 'ALREADY_SACRIFICED':
      showMessage('Esta memória já foi sacrificada.');
      break;
    case 'MEMORY_NOT_FOUND':
      showMessage('Memória não encontrada.');
      break;
    case 'UNAUTHORIZED':
      showMessage('Você não possui esta memória.');
      break;
    default:
      showMessage('Erro ao sacrificar memória.');
  }
} else {
  // Sucesso - atualizar UI e stats
  updatePlayerStats(result.stats);
  showMessage(result.message);
}
```

## 🧪 Testando com Postman

1. Importe a collection abaixo no Postman
2. Configure a variável `baseUrl` como `http://localhost:3000`
3. Configure a variável `userId` com um UUID válido

### Collection JSON (Postman)

```json
{
  "info": {
    "name": "Covenant of Ash API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3000"
    },
    {
      "key": "userId",
      "value": "550e8400-e29b-41d4-a716-446655440000"
    }
  ],
  "item": [
    {
      "name": "Sacrifice Memory",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"userId\": \"{{userId}}\",\n  \"memoryId\": \"memory-id-here\"\n}"
        },
        "url": {
          "raw": "{{baseUrl}}/api/sacrifice",
          "host": ["{{baseUrl}}"],
          "path": ["api", "sacrifice"]
        }
      }
    },
    {
      "name": "Get Profile",
      "request": {
        "method": "GET",
        "url": {
          "raw": "{{baseUrl}}/api/profile/{{userId}}",
          "host": ["{{baseUrl}}"],
          "path": ["api", "profile", "{{userId}}"]
        }
      }
    }
  ]
}
```

