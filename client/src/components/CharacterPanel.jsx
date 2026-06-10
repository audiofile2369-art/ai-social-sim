import React, { useRef, useEffect } from 'react';
import PerceptionPanel from './PerceptionPanel.jsx';

const MODEL_COLORS = { claude: '#3b82f6', gpt: '#22c55e', gemma: '#f97316', npc: '#6b7280' };
const MODEL_FULL_NAMES = { claude: 'Claude (Anthropic)', gpt: 'GPT-4o-mini (OpenAI)', gemma: 'Gemma 3 (Ollama)', npc: 'NPC' };

function Tag({ children, color }) {
  return <span className="inline-block text-xs px-2 py-0.5 rounded-full mr-1 mb-1" style={{ backgroundColor: (color || '#4b5563') + '33', color: color || '#9ca3af', border: `1px solid ${(color || '#4b5563')}55` }}>{children}</span>;
}

function ActionStatus({ action }) {
  if (!action) return null;
  let icon = '💭', label = action;
  if (action === 'idle') { icon = '🌀'; label = 'Idle'; }
  else if (action === 'wander') { icon = '🚶'; label = 'Wandering'; }
  else if (action === 'stay') { icon = '⏸'; label = 'Staying put'; }
  else if (action.startsWith('approach')) { icon = '→'; label = action; }
  else if (action.startsWith('initiate_conversation')) { icon = '💬'; label = 'Starting conversation'; }
  return <div className="flex items-center gap-2 bg-gray-900 rounded px-2 py-1"><span className="text-sm">{icon}</span><span className="text-xs text-gray-300">{label}</span></div>;
}

export default function CharacterPanel({ agent, allAgents, onClose }) {
  const dialogueRef = useRef(null);
  useEffect(() => { if (dialogueRef.current) dialogueRef.current.scrollTop = dialogueRef.current.scrollHeight; }, [agent?.state?.innerDialogueLog?.length]);
  if (!agent) return null;
  const color = MODEL_COLORS[agent.model] || '#888888';
  const innerLog = agent.state?.innerDialogueLog || [];
  const memory = agent.state?.memory || [];
  return (
    <div className="slide-in-right flex flex-col h-full bg-gray-950 border-l border-gray-800 text-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800" style={{ borderTop: `3px solid ${color}` }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">{agent.name}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs px-2 py-0.5 rounded font-mono" style={{ backgroundColor: color + '33', color, border: `1px solid ${color}55` }}>{agent.model?.toUpperCase() || 'AI'}</span>
              <span className="text-xs text-gray-500">{MODEL_FULL_NAMES[agent.model] || ''}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg leading-none px-1 transition-colors">✕</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto log-scroll p-4 space-y-4">
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Personality</h3>
          {agent.personalityMode === 'archetype' && agent.archetype && <p className="text-xs text-gray-300 italic mb-2 bg-gray-900 rounded p-2">{agent.archetype}</p>}
          {agent.customTraits?.length > 0 && <div className="mb-1"><span className="text-xs text-gray-600 mr-1">Traits:</span>{agent.customTraits.map((t) => <Tag key={t} color={color}>{t}</Tag>)}</div>}
          {agent.interests?.length > 0 && <div className="mb-1"><span className="text-xs text-gray-600 mr-1">Interests:</span>{agent.interests.map((i) => <Tag key={i} color="#22c55e">{i}</Tag>)}</div>}
          {agent.fears?.length > 0 && <div className="mb-1"><span className="text-xs text-gray-600 mr-1">Fears:</span>{agent.fears.map((f) => <Tag key={f} color="#ef4444">{f}</Tag>)}</div>}
        </section>
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Status</h3>
          <ActionStatus action={agent.state?.currentAction} />
          {agent.state?.isTalking && <p className="text-xs text-yellow-400 mt-1 flex items-center gap-1"><span>●</span> Currently in conversation</p>}
          {agent.state?.isThinking && <p className="text-xs text-blue-400 mt-1 flex items-center gap-1 thinking-pulse"><span>●</span> Thinking...</p>}
        </section>
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Inner Dialogue ({innerLog.length})</h3>
          <div ref={dialogueRef} className="max-h-48 overflow-y-auto log-scroll space-y-1.5 bg-gray-900 rounded p-2">
            {innerLog.length === 0 ? <p className="text-xs text-gray-600 italic">No thoughts yet...</p> : [...innerLog].reverse().map((entry, idx) => (
              <div key={idx} className="border-b border-gray-800 pb-1.5 last:border-0">
                <p className="text-xs text-gray-400 italic leading-relaxed">{entry.thought}</p>
                <p className="text-xs text-gray-600 mt-0.5"><span className="text-gray-700 mr-1">→</span>{entry.action}<span className="ml-2 text-gray-700">{new Date(entry.timestamp).toLocaleTimeString('en-US', { hour12: false })}</span></p>
              </div>
            ))}
          </div>
        </section>
        {memory.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Memory ({memory.length})</h3>
            <div className="max-h-32 overflow-y-auto log-scroll space-y-1 bg-gray-900 rounded p-2">
              {[...memory].reverse().map((m, idx) => <div key={idx} className="flex gap-2 text-xs"><span className="text-gray-700 flex-shrink-0">{m.timestamp}</span><span className="text-gray-400">{m.text}</span></div>)}
            </div>
          </section>
        )}
        <section><PerceptionPanel agent={agent} allAgents={allAgents} /></section>
      </div>
    </div>
  );
}
