import React, { useState } from 'react';
import { Dumbbell, LogIn, UserPlus, ArrowRight, ShieldCheck, Users, QrCode, Smartphone, Download } from 'lucide-react';
import { loginAccount, signupAccount, isRemoteMode } from '../utils/apiAdapter';

const isAndroidApp = typeof navigator !== 'undefined' && navigator.userAgent.includes('GymManagerAndroid');

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [gymName, setGymName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = mode === 'signup'
        ? await signupAccount({ name, gymName, email, password })
        : await loginAccount({ email, password });
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">GYM-MANAGER</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Create your own private gym workspace — attendance, QR check-in, fees & invoices.
          </p>
        </div>

        {/* Card */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-950 rounded-xl border border-zinc-800 mb-6">
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); }}
              className={`flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Create Gym
            </button>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === 'login' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" /> Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Gym Name</label>
                  <input
                    type="text"
                    required
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                    placeholder="e.g. Iron Paradise Fitness"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Verma"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email or Username</label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@mygym.com"
                autoComplete="username"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-950/50 border border-red-900/60 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white text-zinc-950 font-semibold text-sm rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'signup' ? 'Launch My Gym' : 'Enter My Gym'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Subtle mode note */}
          <div className="mt-5 pt-4 border-t border-zinc-800/80 grid grid-cols-3 gap-2 text-center text-[11px] text-zinc-500">
            <div className="flex flex-col items-center gap-1">
              <Users className="w-3.5 h-3.5 text-zinc-400" />
              <span>Isolated Gym</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <QrCode className="w-3.5 h-3.5 text-zinc-400" />
              <span>QR Check-in</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
              <span>{isRemoteMode() ? 'Cloud Sync' : 'Local Private'}</span>
            </div>
          </div>
        </div>

        {!isAndroidApp && (
          <a
            href="/gym-manager.apk"
            download="GYM-MANAGER.apk"
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-800 hover:border-zinc-700 rounded-xl text-sm font-medium transition-colors"
          >
            <Smartphone className="w-4 h-4 text-zinc-300" />
            <span>Download Android App (APK)</span>
            <Download className="w-4 h-4 text-zinc-400" />
          </a>
        )}

        <p className="text-center text-xs text-zinc-600 mt-5">
          {isRemoteMode()
            ? 'Connected to shared backend server.'
            : 'Each account keeps its own private gym workspace directly on this device.'}
        </p>
      </div>
    </div>
  );
}
