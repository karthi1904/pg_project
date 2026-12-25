import React, { useEffect, useState } from 'react';
import { X, Clock, MapPin, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { formatCurrency, STATUS_META } from '../utils/format';

export default function BookingHistoryModal({ isOpen, onClose, onSelectBooking }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    api
      .getBookings()
      .then((res) => setBookings(res.bookings || []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-volt-400" />
            <h2 className="text-sm font-extrabold">Recent Bookings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-y-auto volt-scroll space-y-2.5">
          {loading ? (
            <div className="py-10 flex items-center justify-center text-xs text-zinc-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-volt-500" />
              Loading bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              No bookings yet. Book your first electrician from the map!
            </div>
          ) : (
            bookings.map((b) => {
              const meta = STATUS_META[b.status] || STATUS_META.pending;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onSelectBooking?.(b);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-volt-400 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-zinc-950 dark:text-white">
                      #{b.bookingCode}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-volt-500 shrink-0" />
                    <span className="truncate">{b.pickupAddress}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-zinc-400">
                      {(b.items || []).length} service(s)
                    </span>
                    <span className="font-extrabold text-zinc-950 dark:text-volt-400">
                      {formatCurrency(b.finalTotal ?? b.estimatedTotal)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
