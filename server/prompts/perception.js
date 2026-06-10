function buildPerceptionPrompt(agent, otherAgent) {
  const personality = agent.personalityMode === 'archetype'
    ? `You are a ${agent.archetype}.`
    : `Traits: ${agent.customTraits.join(', ')}. Interests: ${agent.interests.join(', ')}.`;
  const existingPerception = agent.perceptions[otherAgent.id] || 'No prior impression.';
  const systemPrompt = `You are ${agent.name}. ${personality}
After a conversation, update your impression of someone in one sentence.`;
  const recentExchange = (agent.conversationHistory || [])
    .filter((m) => m.withAgent === otherAgent.id)
    .slice(-6)
    .map((m) => `${m.role === 'assistant' ? agent.name : otherAgent.name}: ${m.content}`)
    .join('\n');
  const userContent = `You just finished talking with ${otherAgent.name} (model: ${otherAgent.model}).
Previous impression: ${existingPerception}

Recent conversation:
${recentExchange || '(brief exchange)'}

Write one sentence describing your updated impression of ${otherAgent.name}. Be specific and honest.`;
  return { systemPrompt, messages: [{ role: 'user', content: userContent }] };
}

module.exports = { buildPerceptionPrompt };
