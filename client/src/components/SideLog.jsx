import React, { useEffect, useRef, useState } from 'react';

const MODEL_COLORS = { claude: '#3b82f6', gpt: '#22c55e', gemma: '#f97316', npc: '#6b7280' };

function formatTime(isoStr) {
  try { return new Date(isoStr).toLocaleTimeString('en-US', { hour12: false }); } catch { return '--:--:--'; }
}

function LogEntry({ entry, agents }) {
  const color = MODEL_COLORS[entry.model] || '#888888';
  if (entry.type === 'system') {
    return (
      <div className="py-1 px-2 text-xs text-gray-500 italic border-l-2 border-gray-700 mb-1">
        <span className="text-gray-600 mr-1">{formatTime(entry.timestamp)}</span>{entry.text}
      </div>
    );
  }
  return (
    <div className="mb-2 px-2 py-1.5 rounded bg-gray-900 border-l-2" style={{ borderColor: color }}>
      <div className="flex items-center gap-1.5 mb-0.5">
        <span className="text-xs font-semibold" style={{ color }}>{entry.agentName || 'Unknown'}</span>
        {entry.model && <span className="text-xs px-1 rounded font-mono" style={{ backgroundColor: color + '22', color }}>{entry.model}</span>}
        <span className="text-gray-600 text-xs ml-auto">{formatTime(entry.timestamp)}</span>
      </div>
      {entry.type === 'thought' && <p className="text-xs text-gray-400 italic leading-relaxed">{entry.text}{entry.action && <span className="ml-1 text-gray-600 not-italic">→ {entry.action}</span>}</p>}
      {entry.type === 'speech' && <p className="text-xs text-gray-200 leading-relaxed">"{entry.text}"</p>}
    </div>
  );
}

export default function SideLog({ log, agents }) {
  const bottomRef = useRef(null);
  const [hiddenAgents, setHiddenAgents] = useState(new Set());
  const [filterType, setFilterType] = useState('all');

  useEffect(() => { if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' }); }, [log]);

  const toggleAgent = (agentId) => setHiddenAgents((prev) => { const next = new Set(prev); next.has(agentId) ? next.delete(agentId) : next.add(agentId); return next; });

  const filteredLog = log.filter((entry) => {
    if (entry.type === 'system') return true;
    if (entry.agentId && hiddenAgents.has(entry.agentId)) return false;
    if (filterType !== 'all' && entry.type !== filterType) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-gray-950 border-l border-gray-800">
      <div className="px-3 py-2 border-b border-gray-800 bg-gray-900">
        <h2 className="text-sm font-semibold text-gray-200 mb-2">Activity Log</h2>
        <div className="flex gap-1 mb-2">
          {['all', 'thought', 'speech'].map((type) => (
            <button key={type} onClick={() => setFilterType(type)} className={`text-xs px-2 py-0.5 rounded capitalize transition-colors ${filterType === type ? 'bg-blue-700 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>{type}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {agents.map((agent) => {
            const color = MODEL_COLORS[agent.model] || '#888';
            const isHidden = hiddenAgents.has(agent.id);
            return <button key={agent.id} onClick={() => toggleAgent(agent.id)} className="text-xs px-2 py-0.5 rounded transition-all" style={{ backgroundColor: isHidden ? '#1f2937' : color + '33', color: isHidden ? '#6b7280' : color, border: `1px solid ${isHidden ? '#374151' : color + '66'}`, textDecoration: isHidden ? 'line-through' : 'none' }}>{agent.name}</button>;
          })}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto log-scroll p-2 space-y-0.5">
        {filteredLog.length === 0 ? <div className="text-center text-gray-600 text-xs mt-8">No activity yet. Simulation is running...</div> : filteredLog.map((entry) => <LogEntry key={entry.id} entry={entry} agents={agents} />)}
        <div ref={bottomRef} />
      </div>
      <div className="px-3 py-1 border-t border-gray-800 bg-gray-900"><span className="text-xs text-gray-600">{filteredLog.length} entries</span></div>
    </div>
  );
}
