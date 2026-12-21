import React, { useState, useEffect } from 'react';
import { Save, Check } from 'lucide-react';

export default function Settings({ settings, onUpdateSettings }) {
  const [formData, setFormData] = useState({
    gym_name: settings?.gym_name || 'FITNESS ZONE GYM',
    gym_phone: settings?.gym_phone || '+91 98765 43210',
    gym_email: settings?.gym_email || 'contact@fitnesszonegym.com',
    gym_address: settings?.gym_address || 'Main Market Road, Opp. City Plaza',
    gym_upi: settings?.gym_upi || 'fitnesszone@upi',
    currency: settings?.currency || '₹'
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        gym_name: settings.gym_name || 'FITNESS ZONE GYM',
        gym_phone: settings.gym_phone || '+91 98765 43210',
        gym_email: settings.gym_email || '',
        gym_address: settings.gym_address || '',
        gym_upi: settings.gym_upi || '',
        currency: settings.currency || '₹'
      });
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      onUpdateSettings(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Settings</h2>
          <p className="text-xs text-zinc-400">Gym details for receipts and ID cards</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          
          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">
              Gym Name *
            </label>
            <input
              type="text"
              required
              value={formData.gym_name}
              onChange={e => setFormData({ ...formData, gym_name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">
                Contact Phone *
              </label>
              <input
                type="text"
                required
                value={formData.gym_phone}
                onChange={e => setFormData({ ...formData, gym_phone: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={formData.gym_email}
                onChange={e => setFormData({ ...formData, gym_email: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">
              Address (Printed on receipts)
            </label>
            <textarea
              value={formData.gym_address}
              onChange={e => setFormData({ ...formData, gym_address: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none h-16"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">
                Gym UPI ID (For WhatsApp reminders)
              </label>
              <input
                type="text"
                placeholder="gym@upi"
                value={formData.gym_upi}
                onChange={e => setFormData({ ...formData, gym_upi: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">
                Currency Symbol
              </label>
              <input
                type="text"
                value={formData.currency}
                onChange={e => setFormData({ ...formData, currency: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 pb-safe flex items-center justify-between border-t border-zinc-800">
            {saved ? (
              <span className="text-xs text-zinc-300 flex items-center gap-1.5 font-medium">
                <Check className="w-4 h-4 text-white" />
                Settings saved successfully.
              </span>
            ) : <span />}

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>

        </form>
      </div>

    </div>
  );
}
