import React, { useState } from 'react';
import {
  Zap,
  User,
  Wrench,
  Loader2,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
  Clock,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage({ onSuccess, darkMode, onToggleDarkMode, backendOnline }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [role, setRole] = useState('customer');
  const [showPassword, setShowPassword] = useState(false);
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
    } catch (err) {
      setError(err.message || 'Authentication failed. Check if the backend server is running.');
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
    <div className="min-h-screen w-screen overflow-y-auto bg-zinc-50 dark:bg-zinc-950 flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="relative lg:w-1/2 xl:w-[54%] bg-zinc-950 text-white px-8 py-10 lg:px-14 lg:py-14 flex flex-col justify-between overflow-hidden shrink-0">
        {/* Subtle electric yellow ambient glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-volt-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 w-96 h-96 rounded-full bg-volt-400/10 blur-3xl" />

        {/* Subtle grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #facc15 1px, transparent 1px), linear-gradient(to bottom, #facc15 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        {/* Brand */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-volt-400 text-zinc-950 flex items-center justify-center shadow-lg shadow-volt-400/20">
              <Zap className="w-6 h-6 fill-zinc-950" />
            </div>
            <div>
              <div className="text-2xl font-extrabold tracking-tight leading-none">
                Volt<span className="text-volt-400">Go</span>
              </div>
              <div className="text-[11px] text-zinc-400 font-medium mt-1">
                On-Demand Home Electrical Services
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                backendOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-zinc-300">{backendOnline ? 'API Live' : 'Starting...'}</span>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative my-10 lg:my-0 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-volt-400/10 border border-volt-400/30 text-volt-400 text-[11px] font-bold mb-5">
            <Zap className="w-3.5 h-3.5 fill-volt-400" />
            <span>Instant Electrician Dispatch</span>
          </div>

          <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Certified electricians, <span className="text-volt-400">live on your map.</span>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed">
            Sign in to view your dashboard, track verified electricians in real time with
            OpenStreetMap routing, and book fixed-price electrical services anytime.
          </p>

          {/* Feature Cards */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800/90">
              <MapPin className="w-5 h-5 text-volt-400 mb-2" />
              <div className="text-xs font-extrabold">Live Map Tracking</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Real-time GPS &amp; OSRM ETA
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800/90">
              <ShieldCheck className="w-5 h-5 text-volt-400 mb-2" />
              <div className="text-xs font-extrabold">OTP-Verified Start</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Safe, licensed professionals
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800/90">
              <Clock className="w-5 h-5 text-volt-400 mb-2" />
              <div className="text-xs font-extrabold">Fast Dispatch</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Upfront transparent pricing
              </div>
            </div>
          </div>
        </div>

        {/* Footer note */}
        <div className="relative flex items-center justify-between text-[11px] text-zinc-500">
          <span>VoltGo Platform • Powered by OpenStreetMap &amp; Socket.io</span>
          <span className="hidden sm:inline">MySQL 8.0 + JWT Secured</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="absolute top-5 right-5 p-2.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-volt-400 shadow-sm hover:scale-105 transition"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-xl p-6 sm:p-8 animate-slide-up">
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-zinc-950 dark:text-white tracking-tight">
              {mode === 'login' ? 'Sign in to VoltGo' : 'Create your account'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {mode === 'login'
                ? 'Enter your credentials to access your dashboard and live map.'
                : 'Register as a customer or certified electrician partner.'}
            </p>
          </div>

          {/* Login / Signup Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-950 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                mode === 'login'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-volt-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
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
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                mode === 'signup'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-volt-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role selection on signup */}
            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2.5 ${
                    role === 'customer'
                      ? 'border-volt-400 bg-volt-50 dark:bg-volt-400/10'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <User className="w-4 h-4 text-volt-600 dark:text-volt-400 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-zinc-950 dark:text-white">
                      Customer
                    </div>
                    <div className="text-[10px] text-zinc-500">Book service</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('electrician')}
                  className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2.5 ${
                    role === 'electrician'
                      ? 'border-volt-400 bg-volt-50 dark:bg-volt-400/10'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <Wrench className="w-4 h-4 text-volt-600 dark:text-volt-400 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-zinc-950 dark:text-white">
                      Electrician
                    </div>
                    <div className="text-[10px] text-zinc-500">Accept jobs</div>
                  </div>
                </button>
              </div>
            )}

            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ananya Verma"
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 99001 22334"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="you@voltgo.in"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Enter password (min 6 chars)"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && role === 'electrician' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    placeholder="MCB, Wiring & Appliances"
                    value={form.specialization}
                    onChange={(e) => handleChange('specialization', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Exp (yrs)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={form.experienceYears}
                    onChange={(e) => handleChange('experienceYears', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-volt-400"
                  />
                </div>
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
              className="w-full py-3 rounded-2xl bg-volt-400 hover:bg-volt-300 disabled:opacity-60 text-zinc-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-volt-400/20 transition"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In & Enter App' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick-fill demo credentials */}
          <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2.5">
              Quick-fill Demo Accounts (password: password123)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('customer@voltgo.in')}
                className="py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-950 hover:bg-volt-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-center gap-1.5 transition"
              >
                <User className="w-3.5 h-3.5 text-volt-500" />
                Customer Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('rajesh@voltgo.in')}
                className="py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-950 hover:bg-volt-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-center gap-1.5 transition"
              >
                <Wrench className="w-3.5 h-3.5 text-volt-500" />
                Electrician Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
