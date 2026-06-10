function buildConversationPrompt(agent, otherAgent, conversationHistory) {
  const personality = agent.personalityMode === 'archetype'
    ? `You are a ${agent.archetype}.`
    : `Traits: ${agent.customTraits.join(', ')}. Interests: ${agent.interests.join(', ')}. Fears: ${agent.fears.join(', ')}.`;
  const perception = agent.perceptions[otherAgent.id] || 'Someone new.';
  const systemPrompt = `You are ${agent.name}, an AI agent in a social simulation. You are having a conversation with ${otherAgent.name}.
${personality}
Your impression of ${otherAgent.name}: ${perception}

Respond naturally and concisely in 1-3 sentences.
If you want to end the conversation, include [END] at the end of your message.
Do NOT include [END] unless you genuinely want to wrap up.`;
  const messages = conversationHistory.length > 0
    ? conversationHistory
    : [{ role: 'user', content: `${otherAgent.name} approaches and says hello.` }];
  return { systemPrompt, messages };
}

module.exports = { buildConversationPrompt };
