function buildInnerDialoguePrompt(agent, allAgents) {
  const otherAgents = allAgents.filter((a) => a.id !== agent.id);
  const agentDescriptions = otherAgents.map((a) => {
    const perception = agent.perceptions[a.id] || 'No impression yet.';
    const dist = Math.round(Math.hypot(a.state.position.x - agent.state.position.x, a.state.position.y - agent.state.position.y));
    return `- ${a.name} (id: ${a.id}, model: ${a.model}, distance: ~${dist}px): ${perception}`;
  }).join('\n');
  const recentMemory = agent.state.memory.slice(-5).map((m) => `  [${m.timestamp}] ${m.text}`).join('\n');
  const personality = agent.personalityMode === 'archetype'
    ? `You are a ${agent.archetype}.`
    : `Traits: ${agent.customTraits.join(', ')}. Interests: ${agent.interests.join(', ')}. Fears: ${agent.fears.join(', ')}.`;
  const systemPrompt = `You are ${agent.name}, an AI agent in a social simulation room.
${personality}
Current action: ${agent.state.currentAction}
Position: (${Math.round(agent.state.position.x)}, ${Math.round(agent.state.position.y)})

You think privately about your situation and decide what to do next. Your response MUST be valid JSON.`;
  const userContent = `Other agents in the room:
${agentDescriptions || '(none visible)'}

Recent memory:
${recentMemory || '(none)'}

Think about: What do you notice? What do you want? What will you do next?

Respond ONLY with valid JSON in this exact format:
{
  "innerThought": "your private thought as a single string",
  "intendedAction": "wander | approach [agent_id] | stay | initiate_conversation [agent_id]",
  "perceptionUpdates": {
    "[agent_id]": "updated perception string or null to clear"
  }
}

Rules:
- intendedAction must be one of: "wander", "stay", "approach <id>", "initiate_conversation <id>"
- Replace <id> with the actual agent id
- perceptionUpdates keys must be actual agent ids from the list above
- Keep innerThought under 150 words`;
  return { systemPrompt, messages: [{ role: 'user', content: userContent }] };
}

module.exports = { buildInnerDialoguePrompt };
