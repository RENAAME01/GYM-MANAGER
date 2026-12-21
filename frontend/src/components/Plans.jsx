import React, { useState } from 'react';
import { Sparkles, Plus, Edit3, Trash2, X } from 'lucide-react';

export default function Plans({ plans, settings, onRefreshPlans }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(1);
  const [amount, setAmount] = useState(1000);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currency = settings?.currency || '₹';

  const openAdd = () => {
    setEditingPlan(null);
    setName('');
    setDuration(1);
    setAmount(1000);
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingPlan(p);
    setName(p.name);
    setDuration(p.duration_months);
    setAmount(p.amount);
    setDescription(p.description || '');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const url = editingPlan ? `/api/plans/${editingPlan.id}` : '/api/plans';
      const method = editingPlan ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          duration_months: Number(duration),
          amount: Number(amount),
          description
        })
      });

      if (!res.ok) throw new Error('Failed to save membership plan.');
      setModalOpen(false);
      onRefreshPlans();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, planName) => {
    if (!window.confirm(`Are you sure you want to delete the plan "${planName}"?`)) return;
    try {
      await fetch(`/api/plans/${id}`, { method: 'DELETE' });
      onRefreshPlans();
    } catch (err) {
      alert('Delete failed.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Membership Plans</h2>
          <p className="text-xs text-zinc-400">Manage plan duration and pricing</p>
        </div>

        <button
          onClick={openAdd}
          className="flex items-center justify-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Plan</span>
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {plans.map((p) => (
          <div 
            key={p.id}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded">
                  {p.duration_months} Month{p.duration_months > 1 ? 's' : ''}
                </span>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => openEdit(p)}
                    className="p-1 rounded text-zinc-400 hover:text-white"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleDelete(p.id, p.name)}
                    className="p-1 rounded text-zinc-400 hover:text-white"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="text-base font-semibold text-white mt-2.5">{p.name}</h3>
              <p className="text-xs text-zinc-400 mt-1 min-h-[32px]">{p.description || 'Full gym facility access'}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-baseline justify-between">
              <div>
                <span className="text-xl font-bold text-white">{currency}{p.amount}</span>
                <span className="text-xs text-zinc-500 ml-1">/ {p.duration_months} mo</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <h3 className="font-semibold text-white text-sm sm:text-base">
                {editingPlan ? 'Edit Membership Plan' : 'Create New Membership Plan'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Plan Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 3 Months Transformation"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Duration (Months) *</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    required
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Fee Rate ({currency}) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Description</label>
                <textarea
                  placeholder="Cardio, strength, and locker access"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm h-16"
                />
              </div>

              <div className="pt-3 pb-safe flex justify-end gap-2 border-t border-zinc-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 text-xs text-zinc-400">Cancel</button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm"
                >
                  {submitting ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
