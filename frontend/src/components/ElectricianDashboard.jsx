import React, { useState } from 'react';
import {
  Power,
  Navigation,
  Check,
  X,
  MapPin,
  Clock,
  KeyRound,
  CheckCircle2,
  BellRing,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { formatCurrency, formatDistance } from '../utils/format';

export default function ElectricianDashboard({
  user,
  isOnline,
  onToggleOnline,
  incomingJob,
  onAcceptJob,
  onRejectJob,
  activeJob,
  onVerifyOtp,
  onUpdateJobStatus,
  isStreamingGps,
  onToggleGpsStream,
  onOpenAuth,
  onCreateTestJob,
  backendOnline,
  onClose,
}) {
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setOtpError('');
    if (otpInput.trim().length !== 4) {
      setOtpError('Enter the 4-digit OTP shared by the customer.');
      return;
    }
    setVerifying(true);
    try {
      await onVerifyOtp(activeJob.id, otpInput.trim());
      setOtpInput('');
    } catch (err) {
      setOtpError(err.message || 'Invalid OTP');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <aside className="absolute z-20 left-0 right-0 bottom-0 md:left-4 md:right-auto md:top-20 md:bottom-4 md:w-[390px] lg:w-[410px] flex flex-col bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t md:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl shadow-float overflow-hidden max-h-[82vh] md:max-h-none animate-slide-up">
      {/* Header */}
      <div className="bg-zinc-950 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-volt-400 text-zinc-950 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold">Partner Console</div>
            <div className="text-[11px] text-zinc-400">
              {user?.role === 'electrician'
                ? `${user.name} • ★ ${user.electrician?.rating || '4.8'}`
                : 'Electrician Mode (Preview / Partner)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Online / Offline Switch */}
          <button
            type="button"
            onClick={onToggleOnline}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-extrabold transition shadow ${
              isOnline
                ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition"
              title="Close partner console"
              aria-label="Close partner console"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto volt-scroll p-4 space-y-4">
        {/* Login Prompt if signed in as customer or guest */}
        {backendOnline && user?.role !== 'electrician' && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
            <span>Sign in as an Electrician partner to accept real MySQL bookings.</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-3 py-1.5 rounded-xl bg-zinc-950 text-volt-400 font-bold shrink-0"
            >
              Sign In
            </button>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-center">
            <div className="text-lg font-extrabold text-zinc-950 dark:text-white">
              {user?.electrician?.totalJobs ?? 342}
            </div>
            <div className="text-[10px] font-semibold text-zinc-500">Jobs Done</div>
          </div>
          <div className="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-center">
            <div className="text-lg font-extrabold text-volt-500">
              ★ {user?.electrician?.rating ?? '4.9'}
            </div>
            <div className="text-[10px] font-semibold text-zinc-500">Rating</div>
          </div>
          <div className="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-center">
            <div className="text-lg font-extrabold text-emerald-500">
              {isOnline ? 'Active' : 'Idle'}
            </div>
            <div className="text-[10px] font-semibold text-zinc-500">Status</div>
          </div>
        </div>

        {/* Incoming Job Popup Card */}
        {incomingJob && !activeJob && (
          <div className="p-4 rounded-3xl bg-zinc-950 text-white border-2 border-volt-400 shadow-glow space-y-3 animate-slide-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-volt-400 text-xs font-extrabold uppercase tracking-wider">
                <BellRing className="w-4 h-4 animate-bounce" />
                <span>New Job Request!</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-volt-400 text-zinc-950 text-[10px] font-extrabold">
                {formatCurrency(incomingJob.booking?.estimatedTotal)}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-white">
                {incomingJob.booking?.customer?.name || 'Nearby Customer'}
              </div>
              <div className="flex items-center gap-1.5 text-zinc-300">
                <MapPin className="w-3.5 h-3.5 text-volt-400 shrink-0" />
                <span className="truncate">{incomingJob.booking?.pickupAddress}</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span className="flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-volt-400" />
                  {formatDistance(incomingJob.distanceKm ?? 1.4)} away
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-volt-400" />
                  ~{incomingJob.etaMinutes ?? 5} min
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(incomingJob.booking?.items || []).map((item, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded-lg bg-zinc-800 text-[11px] font-semibold text-zinc-200"
                >
                  {item.quantity}× {item.name}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onRejectJob}
                className="py-2.5 rounded-2xl bg-zinc-800 hover:bg-rose-600 text-zinc-200 hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <X className="w-4 h-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => onAcceptJob(incomingJob.booking)}
                className="py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                Accept Job
              </button>
            </div>
          </div>
        )}

        {/* Active Assigned Job Panel */}
        {activeJob && (
          <div className="p-4 rounded-3xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-volt-600 dark:text-volt-400">
                  Active Job • {activeJob.bookingCode}
                </div>
                <div className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  {activeJob.customer?.name || 'Customer'}
                </div>
              </div>
              <span className="text-sm font-extrabold text-zinc-950 dark:text-volt-400">
                {formatCurrency(activeJob.estimatedTotal)}
              </span>
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-volt-500 shrink-0" />
              <span className="truncate">{activeJob.pickupAddress}</span>
            </div>

            {/* Live GPS Broadcaster */}
            {['en_route', 'accepted'].includes(activeJob.status) && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onToggleGpsStream}
                  className={`w-full py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    isStreamingGps
                      ? 'bg-emerald-500 text-white'
                      : 'bg-volt-400 hover:bg-volt-300 text-zinc-950'
                  }`}
                >
                  <Radio className={`w-4 h-4 ${isStreamingGps ? 'animate-pulse' : ''}`} />
                  {isStreamingGps ? 'Broadcasting Live GPS...' : 'Start Live GPS Simulation'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateJobStatus(activeJob.id, 'arrived')}
                  className="w-full py-2.5 rounded-2xl bg-zinc-950 dark:bg-zinc-800 text-white text-xs font-bold hover:opacity-90 transition"
                >
                  Mark Arrived at Customer
                </button>
              </div>
            )}

            {/* OTP Verification to Start Work */}
            {activeJob.status === 'arrived' && !activeJob.otpVerified && (
              <form onSubmit={handleOtpSubmit} className="space-y-2 pt-1">
                <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-volt-500" />
                  Enter Customer OTP to Start Work
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="4-digit OTP"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm font-extrabold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-volt-400"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="px-4 py-2 rounded-xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold"
                  >
                    {verifying ? '...' : 'Verify'}
                  </button>
                </div>
                {otpError && <p className="text-[11px] text-rose-500 font-semibold">{otpError}</p>}
              </form>
            )}

            {/* Complete Job */}
            {activeJob.status === 'in_progress' && (
              <button
                type="button"
                onClick={() => onUpdateJobStatus(activeJob.id, 'completed')}
                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Complete Service &amp; Collect {formatCurrency(activeJob.estimatedTotal)}
              </button>
            )}
          </div>
        )}

        {/* Idle waiting state */}
        {!incomingJob && !activeJob && (
          <div className="p-5 rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center space-y-2.5">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-volt-500">
              {isOnline ? <Radio className="w-6 h-6 animate-pulse" /> : <Power className="w-6 h-6 text-zinc-400" />}
            </div>
            <div className="text-sm font-bold text-zinc-900 dark:text-white">
              {isOnline ? 'Waiting for nearby job requests...' : 'You are currently Offline'}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isOnline
                ? 'Keep this console open to receive instant Socket.io booking alerts.'
                : 'Toggle ONLINE above to start appearing on customer maps and receive bookings.'}
            </p>
            {isOnline && (
              <button
                type="button"
                onClick={onCreateTestJob}
                className="mt-2 px-4 py-2 rounded-xl bg-volt-400/20 hover:bg-volt-400 text-zinc-900 dark:text-volt-300 dark:hover:text-zinc-950 text-xs font-extrabold transition"
              >
                Trigger Test Job Popup
              </button>
            )}
          </div>
        )}

        {/* Safety / verification footer */}
        <div className="flex items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900/60 text-[11px] text-zinc-500 dark:text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Your GPS updates broadcast live to nearby customers via WebSockets.</span>
        </div>
      </div>
    </aside>
  );
}
