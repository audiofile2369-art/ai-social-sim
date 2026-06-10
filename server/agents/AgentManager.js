const Agent = require('./Agent');
const NPC = require('./NPC');

class AgentManager {
  constructor() {
    this.agents = [];
    this.npcs = [];
  }

  addAgent(config) {
    const agent = new Agent(config);
    this.agents.push(agent);
    return agent;
  }

  addNPC(config) {
    const npc = new NPC(config);
    this.npcs.push(npc);
    return npc;
  }

  getAgentById(id) {
    return this.agents.find((a) => a.id === id) || this.npcs.find((n) => n.id === id) || null;
  }

  getAllAgents() { return this.agents; }
  getAllNPCs() { return this.npcs; }

  removeAgent(id) {
    const idx = this.agents.findIndex((a) => a.id === id);
    if (idx !== -1) { this.agents.splice(idx, 1); return true; }
    return false;
  }

  updateAgentPosition(id, x, y) {
    const agent = this.getAgentById(id);
    if (agent) { agent.state.position.x = x; agent.state.position.y = y; }
  }

  getAgentsInRange(agentId, range) {
    const source = this.getAgentById(agentId);
    if (!source) return [];
    return [...this.agents, ...this.npcs].filter((a) => {
      if (a.id === agentId) return false;
      return Math.hypot(a.state.position.x - source.state.position.x, a.state.position.y - source.state.position.y) <= range;
    });
  }

  toJSON() {
    return { agents: this.agents.map((a) => a.toJSON()), npcs: this.npcs.map((n) => n.toJSON()), timestamp: new Date().toISOString() };
  }
}

module.exports = AgentManager;
