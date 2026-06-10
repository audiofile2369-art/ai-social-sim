import React, { useState } from 'react';

const MODEL_COLORS = { claude: '#3b82f6', gpt: '#22c55e', gemma: '#f97316', npc: '#6b7280' };

function TriggerBadge({ trigger }) {
  const isInteraction = trigger === 'interaction';
  return <span className={`text-xs px-1.5 py-0.5 rounded font-mono ${isInteraction ? 'bg-yellow-900 text-yellow-400 border border-yellow-700' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>{isInteraction ? 'interaction' : 'passive'}</span>;
}

function PerceptionEntry({ otherId, otherAgent, currentPerception, history }) {
  const [expanded, setExpanded] = useState(false);
  const otherColor = MODEL_COLORS[otherAgent?.model] || '#888';
  const lastEntry = history?.length > 0 ? history[history.length - 1] : null;
  return (
    <div className="mb-3 rounded bg-gray-900 border border-gray-800 overflow-hidden">
      <div className="flex items-start gap-2 p-2 cursor-pointer hover:bg-gray-800 transition-colors" onClick={() => setExpanded(!expanded)}>
        <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: otherColor }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-semibold" style={{ color: otherColor }}>{otherAgent?.name || otherId}</span>
            {lastEntry && <TriggerBadge trigger={lastEntry.triggerType} />}
            {history?.length > 0 && <span className="text-gray-600 text-xs ml-auto">{history.length} update{history.length !== 1 ? 's' : ''}</span>}
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">{currentPerception || <span className="italic text-gray-600">No impression yet</span>}</p>
        </div>
        {history?.length > 1 && <span className="text-gray-600 text-xs flex-shrink-0">{expanded ? '▲' : '▼'}</span>}
      </div>
      {expanded && history?.length > 1 && (
        <div className="border-t border-gray-800 p-2 bg-gray-950">
          <p className="text-xs text-gray-500 mb-2 font-semibold">Perception drift:</p>
          <div className="space-y-1.5">
            {[...history].reverse().map((entry, idx) => (
              <div key={idx} className="flex gap-2 items-start">
                <TriggerBadge trigger={entry.triggerType} />
                <div className="flex-1"><p className="text-xs text-gray-400 italic">{entry.text}</p><p className="text-xs text-gray-700 mt-0.5">{new Date(entry.timestamp).toLocaleTimeString('en-US', { hour12: false })}</p></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PerceptionPanel({ agent, allAgents }) {
  if (!agent) return null;
  const perceptions = agent.state?.perceptions || {};
  const perceptionHistory = agent.state?.perceptionHistory || {};
  const otherAgents = allAgents.filter((a) => a.id !== agent.id);
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Perceptions of Others</h3>
      {otherAgents.length === 0 ? <p className="text-xs text-gray-600 italic">No other agents</p> : otherAgents.map((other) => <PerceptionEntry key={other.id} otherId={other.id} otherAgent={other} currentPerception={perceptions[other.id]} history={perceptionHistory[other.id]} />)}
    </div>
  );
}
