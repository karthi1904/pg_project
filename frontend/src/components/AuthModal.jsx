import React, { useState } from 'react';
import { X, Zap, User, Wrench, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    specialization: 'MCB, Wiring & Appliances',
    experienceYears: '5',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let user;
      if (mode === 'login') {
        user = await login(form.email, form.password);
      } else {
        user = await signup({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role,
          specialization: role === 'electrician' ? form.specialization : undefined,
          experienceYears: role === 'electrician' ? Number(form.experienceYears) : undefined,
        });
      }
      onSuccess?.(user);
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Check if the backend API is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setMode('login');
    setForm((prev) => ({ ...prev, email, password: 'password123' }));
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="bg-zinc-950 px-6 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-volt-400 text-zinc-950 flex items-center justify-center">
              <Zap className="w-5 h-5 fill-zinc-950" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">
                {mode === 'login' ? 'Welcome back to VoltGo' : 'Create VoltGo Account'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                JWT-secured access for customers &amp; partners
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Login / Signup Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition ${
                mode === 'login'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-volt-400 shadow'
                  : 'text-zinc-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition ${
                mode === 'signup'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-volt-400 shadow'
                  : 'text-zinc-500'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Role Selection on Signup */}
          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2 ${
                  role === 'customer'
                    ? 'border-volt-400 bg-volt-50 dark:bg-volt-400/10'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <User className="w-4 h-4 text-volt-600 dark:text-volt-400" />
                <div>
                  <div className="text-xs font-extrabold text-zinc-950 dark:text-white">Customer</div>
                  <div className="text-[10px] text-zinc-500">Book service</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setRole('electrician')}
                className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2 ${
                  role === 'electrician'
                    ? 'border-volt-400 bg-volt-50 dark:bg-volt-400/10'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <Wrench className="w-4 h-4 text-volt-600 dark:text-volt-400" />
                <div>
                  <div className="text-xs font-extrabold text-zinc-950 dark:text-white">Electrician</div>
                  <div className="text-[10px] text-zinc-500">Accept jobs</div>
                </div>
              </button>
            </div>
          )}

          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Full name"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
              />
              <input
                type="tel"
                required
                placeholder="Phone (+91 ...)"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
              />
            </div>
          )}

          <input
            type="email"
            required
            placeholder="Email address"
            value={form.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
          />

          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={form.password}
            onChange={(e) => handleChange('password', e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
          />

          {mode === 'signup' && role === 'electrician' && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Specialization"
                value={form.specialization}
                onChange={(e) => handleChange('specialization', e.target.value)}
                className="col-span-2 px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
              />
              <input
                type="number"
                min={1}
                max={40}
                placeholder="Years"
                value={form.experienceYears}
                onChange={(e) => handleChange('experienceYears', e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-sm font-extrabold flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>

          {/* Seeded quick-fill accounts */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Quick-fill Seeded Accounts (password123)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fillDemo('customer@voltgo.in')}
                className="flex-1 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-volt-100 dark:hover:bg-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 transition"
              >
                Customer Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('rajesh@voltgo.in')}
                className="flex-1 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-volt-100 dark:hover:bg-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 transition"
              >
                Electrician Demo
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
