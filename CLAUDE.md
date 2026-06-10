# AI Social Simulation — Session Context

## What this project is

A top-down 2D social simulation where AI agents powered by different language models (Claude, GPT-4o-mini, Gemma 3) exist in a shared room, wander around, develop inner thoughts, start conversations with each other, and update their perceptions of one another over time. The player observes emergent social behavior in real time.

## What has been built (all 4 phases complete)

### Backend (`/server`)
- Express + Socket.io server on port 3001
- Three LLM wrappers with unified `chat(messages, systemPrompt)` interface:
  - `server/llm/anthropic.js` — Claude via `@anthropic-ai/sdk`, model `claude-sonnet-4-20250514`
  - `server/llm/openai.js` — GPT via `openai` package, model `gpt-4o-mini`
  - `server/llm/ollama.js` — Gemma via Ollama at `http://localhost:11434`, model `gemma3:4b`
- Agent system (`server/agents/`):
  - `Agent.js` — full state: position, inner dialogue log, conversation history, perceptions, memory, isThinking, isTalking
  - `AgentManager.js` — manages all agents and NPCs
  - `NPC.js` — scripted filler characters (no LLM)
- Game loop (`server/gameLoop.js`) — ticks every 4 seconds:
  - Runs inner dialogue prompt for each non-talking agent
  - Parses `intendedAction`: wander / stay / approach [id] / initiate_conversation [id]
  - Moves agents accordingly, triggers async conversations when in range
  - Conversations run asynchronously (don't block the tick loop)
  - After each conversation: both agents update perceptions via LLM
- Prompt templates (`server/prompts/`):
  - `innerDialogue.js` — returns JSON: `{ innerThought, intendedAction, perceptionUpdates }`
  - `conversation.js` — turn-based chat, agent signals end with `[END]`
  - `perception.js` — one-sentence perception update after conversation
- REST API: `GET /api/state`, `POST /api/agents`, `DELETE /api/agents/:id`, `POST /api/simulation/start`, `POST /api/simulation/stop`
- 3 default agents auto-spawn: **Aria** (Claude), **Orion** (GPT), **Zephyr** (Gemma), plus NPC **Barkeep Sam**

### Frontend (`/client`)
- Vite + React + Tailwind CSS + Phaser 3
- `useSocket.js` hook — manages socket.io-client connection, updates agent/NPC state, appends to log
- Phaser canvas (`GameScene.js`) — 800×600 room drawn with colored shapes (no image assets needed):
  - Green tile floor, bar counter, bookshelf with colored books, two tables, couch, plants
  - Agent sprites = colored circles (blue=Claude, green=GPT, orange=Gemma, gray=NPC squares)
  - Name tags + model badges above each sprite
  - Speech bubbles with fade-in/auto-dismiss
  - Pulsing animation when agent is thinking
  - Yellow outline when talking
- `SideLog.jsx` — scrollable live feed of inner thoughts + speech, per-agent toggle, all/thought/speech filter
- `CharacterPanel.jsx` — click a sprite to open: personality, status, inner dialogue history, memory
- `PerceptionPanel.jsx` — inside CharacterPanel: each agent's perception of others, passive vs interaction badges, full drift history
- `Controls.jsx` — Start/Stop simulation, Add Agent form (name + model + archetype), connection status dot

## How to run

```bash
cd ai-social-sim
npm run install:all

cp server/.env.example server/.env
# Fill in: ANTHROPIC_API_KEY, OPENAI_API_KEY
# OLLAMA_BASE_URL defaults to http://localhost:11434 (optional)

npm run dev:server   # terminal 1 — Express on :3001
npm run dev:client   # terminal 2 — Vite on :5173
# Open http://localhost:5173
```

Ollama + Gemma is optional. If not running, Zephyr's turns will fail gracefully and she'll stay idle.

## What's not done / obvious next steps

- **No pixel art sprites** — agents are colored circles, NPCs are squares. The spec called for 16×32 pixel art with walk/idle animations. Suggested source: Kenney.nl "Tiny Town" or LPC spritesheets. Would need to load spritesheet in Phaser preload, set up animation frames per direction, and update `AgentSprite.js` to use sprites instead of graphics.
- **No tileset** — room is drawn with Phaser Graphics primitives. A proper top-down tileset (e.g. Kenney "Topdown Shooter" or LPC) would make it look much better.
- **No pathfinding** — agents move directly toward targets. Furniture is visual only, not collision objects. Adding NavMesh or simple A* would make movement feel more natural.
- **No export/data dump** — the spec mentioned an admin panel to export perception history + inner dialogue logs to JSON for research. Would be a useful addition.
- **Agent removal from UI** — the REST API supports `DELETE /api/agents/:id` but there's no remove button in the UI yet.
- **Perception initialization** — agents start with no impression of each other. You could seed initial perceptions based on archetype for more interesting early behavior.
- **Rate limiting / cost control** — every tick calls 3 LLMs. At 4s intervals with 3 agents that's ~45 API calls/minute. Consider increasing `TICK_INTERVAL` in `shared/constants.js` or adding a cost guard.

## Key files to know

| File | Purpose |
|------|---------|
| `shared/constants.js` | Tick rate, conversation range, room size — tune here |
| `server/gameLoop.js` | Core simulation logic |
| `server/prompts/innerDialogue.js` | The prompt that drives agent behavior — most impactful to tweak |
| `client/src/game/GameScene.js` | Phaser room + sprite management |
| `client/src/game/AgentSprite.js` | Individual agent visuals + interactions |
| `client/src/components/App.jsx` | Main layout + Phaser init |
