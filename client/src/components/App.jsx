import React, { useEffect, useRef, useState, useCallback } from 'react';
import Phaser from 'phaser';
import GameScene from '../game/GameScene.js';
import SideLog from './SideLog.jsx';
import CharacterPanel from './CharacterPanel.jsx';
import Controls from './Controls.jsx';
import useSocket from '../hooks/useSocket.js';
import { ROOM_WIDTH, ROOM_HEIGHT } from '../../../shared/constants.js';

export default function App() {
  const gameRef = useRef(null);
  const sceneRef = useRef(null);
  const containerRef = useRef(null);
  const { agents, npcs, log, connected, startSimulation, stopSimulation, addAgent, removeAgent } = useSocket();
  const [selectedAgentId, setSelectedAgentId] = useState(null);
  const [simulationRunning, setSimulationRunning] = useState(true);

  useEffect(() => {
    if (gameRef.current) return;
    const config = { type: Phaser.AUTO, width: ROOM_WIDTH, height: ROOM_HEIGHT, parent: 'game-container', backgroundColor: '#1a2e1a', scene: [GameScene], antialias: true, roundPixels: true };
    const game = new Phaser.Game(config);
    gameRef.current = game;
    game.events.once('ready', () => { const scene = game.scene.getScene('GameScene'); if (scene) sceneRef.current = scene; });
    const t = setTimeout(() => { if (!sceneRef.current) { const scene = game.scene.getScene('GameScene'); if (scene) sceneRef.current = scene; } }, 500);
    return () => { clearTimeout(t); game.destroy(true); gameRef.current = null; sceneRef.current = null; };
  }, []);

  useEffect(() => { if (sceneRef.current) sceneRef.current.updateState({ agents, npcs }); }, [agents, npcs]);

  useEffect(() => {
    const lastEntry = log[log.length - 1];
    if (!lastEntry || lastEntry.type !== 'speech' || !sceneRef.current) return;
    sceneRef.current.showSpeechBubble(lastEntry.agentId, lastEntry.text);
  }, [log]);

  useEffect(() => {
    const lastEntry = log[log.length - 1];
    if (!lastEntry || lastEntry.type !== 'thought' || !sceneRef.current) return;
    sceneRef.current.setAgentThinking(lastEntry.agentId, true);
    const t = setTimeout(() => { if (sceneRef.current) sceneRef.current.setAgentThinking(lastEntry.agentId, false); }, 2000);
    return () => clearTimeout(t);
  }, [log]);

  useEffect(() => {
    const handler = (e) => setSelectedAgentId(e.detail.agentId);
    window.addEventListener('phaser_agent_selected', handler);
    return () => window.removeEventListener('phaser_agent_selected', handler);
  }, []);

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;
  const handleStart = useCallback(async () => { await startSimulation(); setSimulationRunning(true); }, [startSimulation]);
  const handleStop = useCallback(async () => { await stopSimulation(); setSimulationRunning(false); }, [stopSimulation]);
  const handleAddAgent = useCallback(async (config) => { await addAgent(config); }, [addAgent]);

  return (
    <div className="flex flex-col h-screen w-screen bg-gray-950 overflow-hidden">
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex items-start justify-center bg-black overflow-hidden relative">
          <div id="game-container" ref={containerRef} style={{ width: ROOM_WIDTH, height: ROOM_HEIGHT, maxWidth: '100%', maxHeight: '100%' }} />
          {!connected && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70">
              <div className="bg-gray-900 border border-red-700 rounded-lg p-4 text-center max-w-xs">
                <div className="text-red-400 text-lg mb-2">⚠ Disconnected</div>
                <p className="text-xs text-gray-400">Cannot connect to server at localhost:3001. Make sure the server is running.</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex w-80 flex-shrink-0 flex-col overflow-hidden">
          {selectedAgent ? <CharacterPanel agent={selectedAgent} allAgents={agents} onClose={() => setSelectedAgentId(null)} /> : <SideLog log={log} agents={agents} />}
        </div>
      </div>
      <Controls onStart={handleStart} onStop={handleStop} onAddAgent={handleAddAgent} simulationRunning={simulationRunning} connected={connected} />
    </div>
  );
}
