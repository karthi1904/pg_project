import React from 'react';
import {
  Phone,
  Star,
  ShieldCheck,
  Navigation,
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  X,
  KeyRound,
} from 'lucide-react';
import { formatCurrency, formatDistance, formatEta, STATUS_META } from '../utils/format';

export default function LiveTrackingCard({
  booking,
  liveEtaMin,
  liveDistanceKm,
  progressPct = 0,
  isSimulating,
  onToggleSimulation,
  onResetSimulation,
  onCancel,
  onCompleteDemo,
}) {
  if (!booking) return null;

  const electrician = booking.electrician || {};
  const statusInfo = STATUS_META[booking.status] || STATUS_META.en_route;
  const isCompleted = booking.status === 'completed';
  const isArrived = booking.status === 'arrived' || progressPct >= 100;

  return (
    <aside className="absolute z-20 left-0 right-0 bottom-0 md:left-4 md:right-auto md:bottom-4 md:w-[390px] bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t md:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl shadow-float overflow-hidden animate-slide-up">
      {/* Top Status Strip */}
      <div className="bg-zinc-950 text-white px-5 py-3.5 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-volt-400 animate-pulse" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-volt-400">
              {isArrived && !isCompleted ? 'Arrived at Doorstep' : statusInfo.label}
            </span>
          </div>
          <div className="text-[11px] text-zinc-400 mt-0.5 font-medium">
            Booking #{booking.bookingCode}
          </div>
        </div>

        {/* Live ETA Chip */}
        <div className="text-right">
          <div className="text-xl font-extrabold text-volt-400 leading-none">
            {isCompleted ? 'DONE' : isArrived ? '0 min' : formatEta(liveEtaMin ?? booking.estimatedEtaMin)}
          </div>
          <div className="text-[10px] text-zinc-400 font-semibold mt-0.5">
            {isCompleted ? 'Service finished' : formatDistance(liveDistanceKm ?? booking.distanceKm)}
          </div>
        </div>
      </div>

      {/* Live Progress Bar */}
      <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full bg-gradient-to-r from-volt-500 to-volt-300 transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(6, isCompleted ? 100 : progressPct))}%` }}
        />
      </div>

      <div className="p-5 space-y-4">
        {/* Electrician Profile Card */}
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <img
              src={
                electrician.avatarUrl ||
                `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(
                  electrician.name || 'Electrician'
                )}&backgroundColor=facc15&textColor=111827`
              }
              alt={electrician.name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-volt-400 shadow"
            />
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-zinc-950 text-volt-400 text-[10px] font-extrabold border border-volt-400/50">
              <Star className="w-2.5 h-2.5 fill-volt-400" />
              {electrician.rating || '4.9'}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-extrabold text-zinc-950 dark:text-white truncate">
                {electrician.name || 'Assigned Electrician'}
              </h3>
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" title="Verified Partner" />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {electrician.specialization || 'Certified Home Electrician'}
            </p>
            <p className="text-[11px] font-semibold text-zinc-400 mt-0.5">
              {electrician.totalJobs || 240}+ jobs completed
            </p>
          </div>

          <a
            href={`tel:${(electrician.phone || '+919845011223').replace(/\s+/g, '')}`}
            className="w-11 h-11 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 flex items-center justify-center shadow transition shrink-0"
            title="Call electrician"
          >
            <Phone className="w-5 h-5" />
          </a>
        </div>

        {/* OTP Banner for Starting Work */}
        {!isCompleted && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-volt-50 dark:bg-volt-400/10 border border-volt-300/70 dark:border-volt-400/30">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-zinc-950 text-volt-400 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-zinc-700 dark:text-volt-300">
                  Start Work OTP
                </div>
                <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Share only after arrival
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {String(booking.startOtp || '4821')
                .split('')
                .map((digit, i) => (
                  <span
                    key={i}
                    className="w-7 h-8 rounded-lg bg-zinc-950 text-volt-400 font-extrabold text-sm flex items-center justify-center shadow-sm"
                  >
                    {digit}
                  </span>
                ))}
            </div>
          </div>
        )}

        {/* Services Summary */}
        <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 p-3 space-y-1.5 max-h-24 overflow-y-auto volt-scroll">
          {(booking.items || []).map((item, idx) => (
            <div key={item.id || idx} className="flex items-center justify-between text-xs">
              <span className="text-zinc-700 dark:text-zinc-300 font-medium truncate">
                {item.quantity}× {item.name}
              </span>
              <span className="font-bold text-zinc-950 dark:text-white shrink-0 ml-2">
                {formatCurrency(item.lineTotal)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-zinc-200 dark:border-zinc-800">
            <span className="font-bold text-zinc-500">Estimated Total</span>
            <span className="font-extrabold text-zinc-950 dark:text-volt-400">
              {formatCurrency(booking.estimatedTotal)}
            </span>
          </div>
        </div>

        {/* Localhost GPS Movement Simulator Controls */}
        {!isCompleted && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSimulation}
              disabled={isArrived}
              className={`flex-1 py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                isArrived
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 cursor-default'
                  : isSimulating
                  ? 'bg-zinc-900 text-volt-400 dark:bg-zinc-800'
                  : 'bg-volt-400 hover:bg-volt-300 text-zinc-950'
              }`}
            >
              {isArrived ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Arrived on Map</span>
                </>
              ) : isSimulating ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause GPS Sim</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Simulate Live GPS</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetSimulation}
              className="p-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              title="Replay route simulation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="flex items-center gap-2 pt-1">
          {isCompleted ? (
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-3 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold transition"
            >
              Book Another Electrician
            </button>
          ) : (
            <>
              <div className="flex-1 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                <Navigation className="w-3.5 h-3.5 text-volt-500 shrink-0" />
                <span className="truncate">{electrician.phone || '+91 98450 11223'}</span>
              </div>
              {isArrived && onCompleteDemo && (
                <button
                  type="button"
                  onClick={onCompleteDemo}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition"
                >
                  Mark Done
                </button>
              )}
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold flex items-center gap-1 transition"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </>
          )}
        </div>

        {/* Helpful tiny label */}
        {!isCompleted && (
          <div className="flex items-center justify-center gap-1 text-[10px] text-zinc-400">
            <Clock className="w-3 h-3" />
            <span>Route powered by OSRM &amp; OpenStreetMap • Real-time via Socket.io</span>
          </div>
        )}
      </div>
    </aside>
  );
}
