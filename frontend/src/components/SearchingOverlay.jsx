import React from 'react';
import { Radio, X, Zap, MapPin } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function SearchingOverlay({ booking, notifiedCount, onCancel, onQuickSimulateAccept }) {
  return (
    <aside className="absolute z-20 left-0 right-0 bottom-0 md:left-4 md:right-auto md:bottom-4 md:w-[390px] bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t md:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl shadow-float p-6 animate-slide-up">
      <div className="flex flex-col items-center text-center">
        {/* Ola-style Radar Pulse */}
        <div className="relative w-24 h-24 flex items-center justify-center mb-4">
          <div className="absolute inset-0 rounded-full bg-volt-400/25 animate-ping" />
          <div className="absolute inset-3 rounded-full bg-volt-400/35 animate-pulse" />
          <div className="relative w-14 h-14 rounded-2xl bg-zinc-950 text-volt-400 flex items-center justify-center shadow-lg border-2 border-volt-400">
            <Zap className="w-7 h-7 fill-volt-400" />
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-volt-100 dark:bg-volt-400/15 text-zinc-900 dark:text-volt-300 text-[11px] font-bold mb-2">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Broadcasting via Socket.io</span>
        </div>

        <h2 className="text-lg font-extrabold text-zinc-950 dark:text-white">
          Finding Your Nearest Electrician
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
          Pinged {notifiedCount > 0 ? notifiedCount : 'nearby'} certified electricians. Usually accepted within 15–30 seconds.
        </p>

        {/* Summary pill */}
        <div className="w-full mt-4 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-left space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-500">Booking ID</span>
            <span className="font-extrabold text-zinc-950 dark:text-volt-400">
              {booking?.bookingCode || 'VG-LIVE'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-500">Estimate</span>
            <span className="font-extrabold text-zinc-950 dark:text-white">
              {formatCurrency(booking?.estimatedTotal)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 pt-1 border-t border-zinc-200 dark:border-zinc-800">
            <MapPin className="w-3 h-3 text-volt-500 shrink-0" />
            <span className="truncate">{booking?.pickupAddress}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-2 mt-4">
          {onQuickSimulateAccept && (
            <button
              type="button"
              onClick={onQuickSimulateAccept}
              className="w-full py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold transition"
            >
              Simulate Electrician Accept (Localhost Test)
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Request</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
