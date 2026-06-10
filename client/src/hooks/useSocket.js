import { useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3001';
const MAX_LOG_ENTRIES = 200;

export default function useSocket() {
  const [agents, setAgents] = useState([]);
  const [npcs, setNpcs] = useState([]);
  const [log, setLog] = useState([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  const appendLog = useCallback((entry) => {
    setLog((prev) => { const next = [...prev, entry]; return next.length > MAX_LOG_ENTRIES ? next.slice(-MAX_LOG_ENTRIES) : next; });
  }, []);

  useEffect(() => {
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => { setConnected(true); });
    socket.on('disconnect', () => { setConnected(false); });
    socket.on('init', (data) => { if (data.agents) setAgents(data.agents); if (data.npcs) setNpcs(data.npcs); });
    socket.on('state_update', (data) => { if (data.agents) setAgents(data.agents); if (data.npcs) setNpcs(data.npcs); });
    socket.on('inner_dialogue', (data) => { appendLog({ id: `thought-${Date.now()}-${Math.random()}`, type: 'thought', agentId: data.agentId, agentName: data.agentName, model: data.model, text: data.thought, action: data.action, timestamp: data.timestamp || new Date().toISOString() }); });
    socket.on('conversation_turn', (data) => { appendLog({ id: `speech-${Date.now()}-${Math.random()}`, type: 'speech', agentId: data.agentId, agentName: data.agentName, model: data.model, text: data.text, timestamp: data.timestamp || new Date().toISOString(), conversationWith: data.conversationWith }); });
    socket.on('conversation_start', (data) => { appendLog({ id: `convo-start-${Date.now()}`, type: 'system', text: `💬 ${data.agentA.name} and ${data.agentB.name} started a conversation`, timestamp: data.timestamp || new Date().toISOString() }); });
    socket.on('conversation_end', (data) => { appendLog({ id: `convo-end-${Date.now()}`, type: 'system', text: `✓ Conversation between ${data.agentA.name} and ${data.agentB.name} ended`, timestamp: data.timestamp || new Date().toISOString() }); });
    return () => { socket.disconnect(); };
  }, [appendLog]);

  const startSimulation = useCallback(async () => { try { await fetch(`${SERVER_URL}/api/simulation/start`, { method: 'POST' }); } catch (err) { console.error('[useSocket] start simulation error:', err); } }, []);
  const stopSimulation = useCallback(async () => { try { await fetch(`${SERVER_URL}/api/simulation/stop`, { method: 'POST' }); } catch (err) { console.error('[useSocket] stop simulation error:', err); } }, []);
  const addAgent = useCallback(async (config) => { try { const res = await fetch(`${SERVER_URL}/api/agents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) }); return await res.json(); } catch (err) { console.error('[useSocket] add agent error:', err); } }, []);
  const removeAgent = useCallback(async (id) => { try { await fetch(`${SERVER_URL}/api/agents/${id}`, { method: 'DELETE' }); } catch (err) { console.error('[useSocket] remove agent error:', err); } }, []);

  return { agents, npcs, log, connected, startSimulation, stopSimulation, addAgent, removeAgent, socket: socketRef.current };
}
