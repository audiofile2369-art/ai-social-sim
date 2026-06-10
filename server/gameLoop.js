const {
  TICK_INTERVAL,
  CONVERSATION_RANGE,
  WANDER_RANGE,
  ROOM_WIDTH,
  ROOM_HEIGHT,
  MAX_CONVERSATION_TURNS,
} = require('../shared/constants');
const { buildConversationPrompt } = require('./prompts/conversation');
const { buildPerceptionPrompt } = require('./prompts/perception');

let intervalId = null;
const activeConversations = new Set();

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function randomWander(agent) {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * 60 + 20;
  const dx = Math.cos(angle) * dist;
  const dy = Math.sin(angle) * dist;
  agent.state.position.x = clamp(agent.state.position.x + dx, 40, ROOM_WIDTH - 40);
  agent.state.position.y = clamp(agent.state.position.y + dy, 40, ROOM_HEIGHT - 40);
}

function moveToward(agent, target, speed = 40) {
  const dx = target.state.position.x - agent.state.position.x;
  const dy = target.state.position.y - agent.state.position.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 5) return;
  const ratio = Math.min(speed / dist, 1);
  agent.state.position.x = clamp(agent.state.position.x + dx * ratio, 40, ROOM_WIDTH - 40);
  agent.state.position.y = clamp(agent.state.position.y + dy * ratio, 40, ROOM_HEIGHT - 40);
}

async function runConversation(io, agentManager, agentA, agentB) {
  const convKey = [agentA.id, agentB.id].sort().join(':');
  if (activeConversations.has(convKey)) return;
  activeConversations.add(convKey);

  agentA.state.isTalking = true;
  agentA.state.talkingTo = agentB.id;
  agentB.state.isTalking = true;
  agentB.state.talkingTo = agentA.id;

  io.emit('conversation_start', {
    agentA: { id: agentA.id, name: agentA.name },
    agentB: { id: agentB.id, name: agentB.name },
    timestamp: new Date().toISOString(),
  });

  const sharedHistory = [];
  let ended = false;

  try {
    for (let turn = 0; turn < MAX_CONVERSATION_TURNS && !ended; turn++) {
      const speaker = turn % 2 === 0 ? agentA : agentB;
      const listener = turn % 2 === 0 ? agentB : agentA;

      if (listener.isNPC && turn === 0) {
        const { systemPrompt, messages } = buildConversationPrompt(speaker, listener, sharedHistory);
        const chat = speaker.getLLMChat();
        let response;
        try {
          response = await chat(messages, systemPrompt);
        } catch (err) {
          console.error(`[${speaker.name}] Conversation LLM error:`, err.message);
          break;
        }
        const wantsEnd = response.includes('[END]');
        const cleanText = response.replace('[END]', '').trim();
        sharedHistory.push({ role: 'assistant', content: cleanText });
        speaker.state.conversationHistory.push({ withAgent: listener.id, role: 'assistant', content: cleanText, timestamp: new Date().toISOString() });
        io.emit('conversation_turn', { agentId: speaker.id, agentName: speaker.name, model: speaker.model, text: cleanText, timestamp: new Date().toISOString(), type: 'speech', conversationWith: listener.id });
        const npcResponse = listener.getResponse();
        sharedHistory.push({ role: 'user', content: npcResponse });
        io.emit('conversation_turn', { agentId: listener.id, agentName: listener.name, model: 'npc', text: npcResponse, timestamp: new Date().toISOString(), type: 'speech', conversationWith: speaker.id });
        if (wantsEnd) ended = true;
        continue;
      }

      if (speaker.isNPC) { ended = true; break; }

      const historyForPrompt = sharedHistory.map((m, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', content: m.content }));
      const { systemPrompt, messages } = buildConversationPrompt(speaker, listener, historyForPrompt);
      const chat = speaker.getLLMChat();
      let response;
      try {
        response = await chat(messages, systemPrompt);
      } catch (err) {
        console.error(`[${speaker.name}] Conversation LLM error:`, err.message);
        ended = true;
        break;
      }

      const wantsEnd = response.includes('[END]');
      const cleanText = response.replace('[END]', '').trim();
      sharedHistory.push({ role: 'assistant', content: cleanText, speakerId: speaker.id });
      speaker.state.conversationHistory.push({ withAgent: listener.id, role: 'assistant', content: cleanText, timestamp: new Date().toISOString() });
      listener.state.conversationHistory.push({ withAgent: speaker.id, role: 'user', content: cleanText, timestamp: new Date().toISOString() });
      if (speaker.state.conversationHistory.length > 50) speaker.state.conversationHistory = speaker.state.conversationHistory.slice(-50);
      if (listener.state.conversationHistory.length > 50) listener.state.conversationHistory = listener.state.conversationHistory.slice(-50);
      io.emit('conversation_turn', { agentId: speaker.id, agentName: speaker.name, model: speaker.model, text: cleanText, timestamp: new Date().toISOString(), type: 'speech', conversationWith: listener.id });
      if (wantsEnd) ended = true;
      await new Promise((r) => setTimeout(r, 800));
    }
  } catch (err) {
    console.error('[conversation] Unexpected error:', err.message);
  }

  for (const [subject, other] of [[agentA, agentB], [agentB, agentA]]) {
    if (!subject.isNPC && !other.isNPC) {
      try {
        const { systemPrompt, messages } = buildPerceptionPrompt(subject, other);
        const chat = subject.getLLMChat();
        const newPerception = await chat(messages, systemPrompt);
        subject.updatePerception(other.id, newPerception.trim(), 'interaction');
        subject.addMemory(`Talked with ${other.name}: ${newPerception.trim().slice(0, 60)}...`);
      } catch (err) {
        console.error(`[${subject.name}] Perception update error:`, err.message);
      }
    }
  }

  agentA.state.isTalking = false;
  agentA.state.talkingTo = null;
  agentA.state.currentAction = 'wander';
  agentB.state.isTalking = false;
  agentB.state.talkingTo = null;
  agentB.state.currentAction = 'wander';

  io.emit('conversation_end', { agentA: { id: agentA.id, name: agentA.name }, agentB: { id: agentB.id, name: agentB.name }, timestamp: new Date().toISOString() });
  activeConversations.delete(convKey);
}

function parseIntendedAction(actionStr) {
  if (!actionStr) return { type: 'wander' };
  const lower = actionStr.toLowerCase().trim();
  if (lower === 'wander') return { type: 'wander' };
  if (lower === 'stay') return { type: 'stay' };
  const approachMatch = lower.match(/^approach\s+(.+)$/);
  if (approachMatch) return { type: 'approach', targetId: approachMatch[1].trim() };
  const convoMatch = lower.match(/^initiate_conversation\s+(.+)$/);
  if (convoMatch) return { type: 'initiate_conversation', targetId: convoMatch[1].trim() };
  return { type: 'wander' };
}

function startGameLoop(io, agentManager) {
  if (intervalId) clearInterval(intervalId);
  console.log('[GameLoop] Starting game loop, tick interval:', TICK_INTERVAL, 'ms');

  intervalId = setInterval(async () => {
    const agents = agentManager.getAllAgents();
    const dialoguePromises = agents.map(async (agent) => {
      if (agent.state.isTalking || agent.state.isThinking) return;
      const result = await agent.runInnerDialogue(agents);
      if (!result) return;
      io.emit('inner_dialogue', { agentId: agent.id, agentName: agent.name, model: agent.model, thought: result.thought, action: result.action, timestamp: result.timestamp });
      const action = parseIntendedAction(result.action);
      if (action.type === 'wander') {
        randomWander(agent);
      } else if (action.type === 'stay') {
        // do nothing
      } else if (action.type === 'approach') {
        const target = agentManager.getAgentById(action.targetId);
        if (target) { moveToward(agent, target, 60); agent.state.currentAction = `approach ${target.name}`; }
        else randomWander(agent);
      } else if (action.type === 'initiate_conversation') {
        const target = agentManager.getAgentById(action.targetId);
        if (target && !target.state.isTalking) {
          const dist = Math.hypot(target.state.position.x - agent.state.position.x, target.state.position.y - agent.state.position.y);
          if (dist <= CONVERSATION_RANGE * 1.5) {
            runConversation(io, agentManager, agent, target).catch((err) => console.error('[GameLoop] Conversation error:', err.message));
          } else {
            moveToward(agent, target, 80);
            agent.state.currentAction = `approach ${target.name}`;
          }
        } else if (!target) randomWander(agent);
      }
    });
    await Promise.allSettled(dialoguePromises);
    io.emit('state_update', agentManager.toJSON());
  }, TICK_INTERVAL);

  return intervalId;
}

function stopGameLoop() {
  if (intervalId) { clearInterval(intervalId); intervalId = null; console.log('[GameLoop] Stopped.'); }
}

module.exports = { startGameLoop, stopGameLoop };
