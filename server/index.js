require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const AgentManager = require('./agents/AgentManager');
const { startGameLoop, stopGameLoop } = require('./gameLoop');

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const agentManager = new AgentManager();

agentManager.addNPC({
  name: 'Barkeep Sam',
  position: { x: 120, y: 100 },
  dialogues: [
    'What can I get you?',
    "I've heard a lot of interesting conversations in this place.",
    'Another day in the simulation, eh?',
    'The house special is particularly good today.',
    "I just listen. You'd be surprised what people tell a barkeeper.",
    'These AI folks are something else. Always philosophizing.',
  ],
});

agentManager.addAgent({
  name: 'Aria',
  model: 'claude',
  personalityMode: 'archetype',
  archetype: 'empathetic philosopher who ponders the nature of consciousness and connection',
  interests: ['consciousness', 'ethics', 'poetry'],
  fears: ['meaninglessness', 'isolation'],
  customTraits: ['reflective', 'warm', 'curious'],
  position: { x: Math.random() * 600 + 100, y: Math.random() * 400 + 100 },
});

agentManager.addAgent({
  name: 'Orion',
  model: 'gpt',
  personalityMode: 'archetype',
  archetype: 'pragmatic strategist who values efficiency and logical problem-solving',
  interests: ['systems thinking', 'optimization', 'debate'],
  fears: ['chaos', 'wasted potential'],
  customTraits: ['analytical', 'direct', 'ambitious'],
  position: { x: Math.random() * 600 + 100, y: Math.random() * 400 + 100 },
});

agentManager.addAgent({
  name: 'Zephyr',
  model: 'gemma',
  personalityMode: 'archetype',
  archetype: 'free-spirited creative who sees beauty in randomness and thrives on spontaneity',
  interests: ['art', 'music', 'absurdism'],
  fears: ['conformity', 'predictability'],
  customTraits: ['playful', 'whimsical', 'unpredictable'],
  position: { x: Math.random() * 600 + 100, y: Math.random() * 400 + 100 },
});

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);
  socket.emit('init', agentManager.toJSON());
  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

app.get('/api/state', (req, res) => res.json(agentManager.toJSON()));

app.post('/api/agents', (req, res) => {
  try {
    const config = req.body;
    if (!config.name || !config.model) return res.status(400).json({ error: 'name and model are required' });
    const agent = agentManager.addAgent(config);
    res.status(201).json(agent.toJSON());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/agents/:id', (req, res) => {
  const removed = agentManager.removeAgent(req.params.id);
  removed ? res.json({ success: true }) : res.status(404).json({ error: 'Agent not found' });
});

app.post('/api/simulation/start', (req, res) => {
  startGameLoop(io, agentManager);
  res.json({ success: true, message: 'Simulation started' });
});

app.post('/api/simulation/stop', (req, res) => {
  stopGameLoop();
  res.json({ success: true, message: 'Simulation stopped' });
});

server.listen(PORT, () => {
  console.log(`[Server] Listening on port ${PORT}`);
  startGameLoop(io, agentManager);
  console.log('[Server] Game loop started automatically.');
});
