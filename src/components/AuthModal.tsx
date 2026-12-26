'use client';

import { useState } from 'react';
import { ShieldCheck, User as UserIcon, X } from 'lucide-react';
import type { User } from '@/lib/types';
import { ModalDialog } from './ModalDialog';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
  reasonMessage?: string;
}

export function AuthModal({ open, onClose, onAuthenticated, reasonMessage }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitCredentials = async (targetEmail: string, targetPassword: string, targetName?: string, targetMode: 'login' | 'register' = mode) => {
    setError(null);
    setLoading(true);
    try {
      const endpoint = targetMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        targetMode === 'login'
          ? { email: targetEmail, password: targetPassword }
          : { name: targetName ?? name, email: targetEmail, password: targetPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.user);
      setPassword('');
      onClose();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCredentials(email, password, name, mode);
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    await submitCredentials(demoEmail, demoPassword, undefined, 'login');
  };

  return (
    <ModalDialog open={open} onClose={onClose} ariaLabel="Account authentication" className="max-w-md">
      <div className="relative p-6 sm:p-7 text-zinc-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <h2 className="text-xl font-bold text-white">
            {mode === 'login' ? 'Sign in to Beats Store' : 'Create Customer Account'}
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            {reasonMessage || 'Track orders, save checkout details, or manage catalog as Admin.'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-zinc-900 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-[#ff1f44] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'register' ? 'bg-[#ff1f44] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {error ? (
          <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff1f44] focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-zinc-300">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff1f44] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-zinc-300">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff1f44] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#ff1f44] py-2.5 text-sm font-semibold text-white hover:bg-[#e11d48] disabled:opacity-60 transition"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Instant Demo Accounts
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin('demo@beats-audio.dev', 'Customer@123')}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/80 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/30 hover:bg-zinc-800 transition"
            >
              <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
              Demo Customer
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin('admin@beats-audio.dev', 'Admin@123')}
              className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
