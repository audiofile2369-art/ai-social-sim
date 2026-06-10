const { v4: uuidv4 } = require('uuid');
const { MAX_MEMORY_ENTRIES, ROOM_WIDTH, ROOM_HEIGHT } = require('../../shared/constants');
const { buildInnerDialoguePrompt } = require('../prompts/innerDialogue');

class Agent {
  constructor(config) {
    this.id = config.id || uuidv4();
    this.name = config.name;
    this.model = config.model;
    this.personalityMode = config.personalityMode || 'archetype';
    this.archetype = config.archetype || 'curious wanderer';
    this.customTraits = config.customTraits || [];
    this.interests = config.interests || [];
    this.fears = config.fears || [];
    this.state = {
      position: config.position || { x: Math.random() * (ROOM_WIDTH - 100) + 50, y: Math.random() * (ROOM_HEIGHT - 100) + 50 },
      currentAction: 'idle',
      innerDialogueLog: [],
      conversationHistory: [],
      perceptions: {},
      memory: [],
      isTalking: false,
      talkingTo: null,
      isThinking: false,
    };
    this.perceptions = this.state.perceptions;
    this.conversationHistory = this.state.conversationHistory;
  }

  getLLMChat() {
    switch (this.model) {
      case 'claude': return require('../llm/anthropic').chat;
      case 'gpt': return require('../llm/openai').chat;
      case 'gemma': return require('../llm/ollama').chat;
      default: return require('../llm/anthropic').chat;
    }
  }

  async runInnerDialogue(allAgents) {
    if (this.state.isTalking) return null;
    this.state.isThinking = true;
    try {
      const { systemPrompt, messages } = buildInnerDialoguePrompt(this, allAgents);
      const chat = this.getLLMChat();
      const rawResponse = await chat(messages, systemPrompt);
      let result;
      try {
        result = JSON.parse(rawResponse);
      } catch {
        const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) result = JSON.parse(jsonMatch[0]);
        else throw new Error('No valid JSON found in response');
      }
      const innerThought = result.innerThought || '...';
      const intendedAction = result.intendedAction || 'wander';
      const perceptionUpdates = result.perceptionUpdates || {};
      this.state.innerDialogueLog.push({ timestamp: new Date().toISOString(), thought: innerThought, action: intendedAction });
      if (this.state.innerDialogueLog.length > 20) this.state.innerDialogueLog = this.state.innerDialogueLog.slice(-20);
      for (const [agentId, perception] of Object.entries(perceptionUpdates)) {
        if (perception !== null && perception !== undefined) this.updatePerception(agentId, perception, 'passive');
      }
      this.addMemory(`Thought: ${innerThought.slice(0, 80)}${innerThought.length > 80 ? '...' : ''}`);
      this.state.currentAction = intendedAction;
      this.state.isThinking = false;
      return { agentId: this.id, agentName: this.name, model: this.model, thought: innerThought, action: intendedAction, timestamp: new Date().toISOString() };
    } catch (err) {
      console.error(`[${this.name}] Inner dialogue error:`, err.message);
      this.state.isThinking = false;
      this.state.currentAction = 'wander';
      return null;
    }
  }

  updatePosition(dx, dy) {
    this.state.position.x = Math.max(20, Math.min(ROOM_WIDTH - 20, this.state.position.x + dx));
    this.state.position.y = Math.max(20, Math.min(ROOM_HEIGHT - 20, this.state.position.y + dy));
  }

  updatePerception(agentId, newPerception, triggerType = 'passive') {
    const existing = this.state.perceptions[agentId];
    this.state.perceptions[agentId] = newPerception;
    this.perceptions[agentId] = newPerception;
    if (!this._perceptionHistory) this._perceptionHistory = {};
    if (!this._perceptionHistory[agentId]) this._perceptionHistory[agentId] = [];
    this._perceptionHistory[agentId].push({ text: newPerception, previous: existing || null, triggerType, timestamp: new Date().toISOString() });
    if (this._perceptionHistory[agentId].length > 10) this._perceptionHistory[agentId] = this._perceptionHistory[agentId].slice(-10);
  }

  addMemory(text) {
    this.state.memory.push({ text, timestamp: new Date().toLocaleTimeString() });
    if (this.state.memory.length > MAX_MEMORY_ENTRIES) this.state.memory = this.state.memory.slice(-MAX_MEMORY_ENTRIES);
  }

  toJSON() {
    return {
      id: this.id, name: this.name, model: this.model, personalityMode: this.personalityMode,
      archetype: this.archetype, customTraits: this.customTraits, interests: this.interests, fears: this.fears,
      state: {
        position: this.state.position, currentAction: this.state.currentAction,
        innerDialogueLog: this.state.innerDialogueLog, conversationHistory: this.state.conversationHistory,
        perceptions: this.state.perceptions, perceptionHistory: this._perceptionHistory || {},
        memory: this.state.memory, isTalking: this.state.isTalking, talkingTo: this.state.talkingTo, isThinking: this.state.isThinking,
      },
    };
  }
}

module.exports = Agent;
