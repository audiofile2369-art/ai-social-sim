import React, { useState } from 'react';

const MODEL_OPTIONS = [{ value: 'claude', label: 'Claude (Anthropic)' }, { value: 'gpt', label: 'GPT-4o-mini (OpenAI)' }, { value: 'gemma', label: 'Gemma 3 (Ollama)' }];
const ARCHETYPE_SUGGESTIONS = ['stoic philosopher', 'charismatic storyteller', 'anxious perfectionist', 'free-spirited rebel', 'empathetic healer', 'cynical realist', 'optimistic visionary'];

export default function Controls({ onStart, onStop, onAddAgent, simulationRunning, connected }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', model: 'claude', archetype: '', personalityMode: 'archetype' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddAgent({ name: formData.name.trim(), model: formData.model, personalityMode: formData.personalityMode, archetype: formData.archetype || 'curious wanderer', customTraits: [], interests: [], fears: [] });
      setFormData({ name: '', model: 'claude', archetype: '', personalityMode: 'archetype' });
      setShowAddForm(false);
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-gray-900 border-t border-gray-800 text-sm flex-wrap">
      <div className="flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} title={connected ? 'Connected' : 'Disconnected'} />
        <span className="text-xs text-gray-500">{connected ? 'Connected' : 'Disconnected'}</span>
      </div>
      <div className="w-px h-5 bg-gray-700" />
      <button onClick={simulationRunning ? onStop : onStart} className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${simulationRunning ? 'bg-red-800 hover:bg-red-700 text-red-100' : 'bg-green-800 hover:bg-green-700 text-green-100'}`}>
        {simulationRunning ? '⏹ Stop' : '▶ Start'} Simulation
      </button>
      <button onClick={() => setShowAddForm(!showAddForm)} className="px-3 py-1.5 rounded text-xs font-semibold bg-blue-900 hover:bg-blue-800 text-blue-100 transition-colors">{showAddForm ? '✕ Cancel' : '+ Add Agent'}</button>
      {showAddForm && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-wrap">
          <input type="text" placeholder="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white w-24 focus:outline-none focus:border-blue-500" required />
          <select value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500">
            {MODEL_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <div className="relative">
            <input type="text" placeholder="Archetype (optional)" value={formData.archetype} onChange={(e) => setFormData({ ...formData, archetype: e.target.value })} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white w-40 focus:outline-none focus:border-blue-500" list="archetype-suggestions" />
            <datalist id="archetype-suggestions">{ARCHETYPE_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <button type="submit" disabled={isSubmitting || !formData.name.trim()} className="px-3 py-1 rounded text-xs font-semibold bg-purple-800 hover:bg-purple-700 text-white transition-colors disabled:opacity-50">{isSubmitting ? 'Adding...' : 'Add'}</button>
        </form>
      )}
      <div className="ml-auto text-xs text-gray-600">AI Social Simulation</div>
    </div>
  );
}
