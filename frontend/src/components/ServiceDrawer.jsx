import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Clock,
  Check,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users,
  ArrowRight,
  Loader2,
  X,
} from 'lucide-react';
import { ServiceIcon } from '../utils/icons';
import { formatCurrency } from '../utils/format';

export default function ServiceDrawer({
  services = [],
  selectedItems = {},
  onToggleService,
  onChangeQuantity,
  nearbyCount = 0,
  address,
  notes,
  onChangeNotes,
  onConfirm,
  submitting,
  backendOnline,
  onClose,
}) {
  const [expanded, setExpanded] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = new Set(services.map((s) => s.category));
    return ['All', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (activeCategory === 'All') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const { count, totalPrice, totalDuration } = useMemo(() => {
    let c = 0;
    let p = 0;
    let d = 0;
    for (const s of services) {
      const qty = selectedItems[s.id] || 0;
      if (qty > 0) {
        c += qty;
        p += s.basePrice * qty;
        d += (s.estimatedDurationMin || 30) * qty;
      }
    }
    return { count: c, totalPrice: p, totalDuration: d };
  }, [services, selectedItems]);

  return (
    <aside
      className={`absolute z-20 left-0 right-0 bottom-0 md:left-4 md:right-auto md:top-20 md:bottom-4 md:w-[390px] lg:w-[410px] flex flex-col bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t md:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl shadow-float transition-all duration-300 animate-slide-up ${
        expanded ? 'max-h-[76vh] md:max-h-none' : 'max-h-[140px] md:max-h-none'
      }`}
    >
      {/* Mobile Drag Handle */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="md:hidden w-full flex flex-col items-center pt-2.5 pb-1 text-zinc-400"
        aria-label="Toggle service sheet"
      >
        <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mb-1" />
        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
          {expanded ? (
            <>
              <span>Minimize</span>
              <ChevronDown className="w-3 h-3" />
            </>
          ) : (
            <>
              <span>Choose Services</span>
              <ChevronUp className="w-3 h-3" />
            </>
          )}
        </div>
      </button>

      {/* Header */}
      <div className="px-5 pt-2 md:pt-5 pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-zinc-950 dark:text-white tracking-tight">
              Need an Electrician?
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-volt-500 shrink-0" />
              <span className="truncate max-w-[230px]">{address || 'Pin location on map'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 shrink-0">
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                {nearbyCount} nearby
              </span>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition"
                title="Close services menu"
                aria-label="Close services menu"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 mt-3 overflow-x-auto volt-scroll pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${
                activeCategory === cat
                  ? 'bg-zinc-950 text-volt-400 dark:bg-volt-400 dark:text-zinc-950'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Service List */}
      <div className="flex-1 overflow-y-auto volt-scroll px-4 py-3 space-y-2.5">
        {filteredServices.map((service) => {
          const qty = selectedItems[service.id] || 0;
          const isSelected = qty > 0;

          return (
            <div
              key={service.id}
              onClick={() => !isSelected && onToggleService(service.id)}
              className={`group relative flex items-center gap-3 p-3 rounded-2xl border-2 transition cursor-pointer ${
                isSelected
                  ? 'border-volt-400 bg-volt-50/70 dark:bg-volt-400/10'
                  : 'border-zinc-100 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition ${
                  isSelected
                    ? 'bg-zinc-950 text-volt-400 dark:bg-volt-400 dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-volt-400 group-hover:bg-volt-100 dark:group-hover:bg-zinc-700'
                }`}
              >
                <ServiceIcon name={service.icon} className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                    {service.name}
                  </h3>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-zinc-950 dark:bg-volt-400 text-volt-400 dark:text-zinc-950 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                  {service.description}
                </p>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="text-xs font-extrabold text-zinc-950 dark:text-volt-300">
                    {formatCurrency(service.basePrice)}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                    <Clock className="w-3 h-3" />
                    ~{service.estimatedDurationMin} min
                  </span>
                </div>
              </div>

              {/* Quantity Control or Add Pill */}
              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                {isSelected ? (
                  <div className="flex items-center gap-1 bg-zinc-950 dark:bg-zinc-900 rounded-xl p-1 border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(service.id, qty - 1)}
                      className="w-6 h-6 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center transition"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-extrabold text-volt-400">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(service.id, qty + 1)}
                      className="w-6 h-6 rounded-lg bg-volt-400 hover:bg-volt-300 text-zinc-950 flex items-center justify-center transition"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleService(service.id)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-volt-400 hover:text-zinc-950 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition"
                  >
                    + Add
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Optional Notes */}
        {count > 0 && (
          <div className="pt-1">
            <input
              type="text"
              value={notes}
              onChange={(e) => onChangeNotes(e.target.value)}
              placeholder="Optional note (e.g., 2nd floor, bedroom fan sparking)..."
              className="w-full px-3.5 py-2.5 rounded-2xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-volt-400"
            />
          </div>
        )}
      </div>

      {/* Sticky Footer CTA */}
      <div className="p-4 border-t border-zinc-100 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90 md:rounded-b-3xl">
        {count > 0 ? (
          <div className="flex items-center justify-between mb-3 px-1">
            <div>
              <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {count} {count === 1 ? 'service' : 'services'} • ~{totalDuration} min est.
              </div>
              <div className="text-xl font-extrabold text-zinc-950 dark:text-white tracking-tight">
                {formatCurrency(totalPrice)}
                <span className="text-[11px] font-medium text-zinc-400 ml-1">est.</span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3 h-3" />
              Pay after service
            </div>
          </div>
        ) : (
          <div className="text-center text-xs text-zinc-500 dark:text-zinc-400 mb-2.5">
            Select one or more electrical services above
          </div>
        )}

        <button
          type="button"
          disabled={count === 0 || submitting}
          onClick={onConfirm}
          className={`w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition ${
            count > 0 && !submitting
              ? 'bg-volt-400 hover:bg-volt-300 text-zinc-950 shadow-lg shadow-volt-400/25 active:scale-[0.99]'
              : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
          }`}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Broadcasting Request...</span>
            </>
          ) : (
            <>
              <span>Confirm &amp; Find Electrician</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {!backendOnline && (
          <p className="text-[10px] text-center text-amber-600 dark:text-amber-400 mt-2 font-medium">
            Demo Mode active (API offline) — full map, OSRM routing &amp; live tracking simulated.
          </p>
        )}
      </div>
    </aside>
  );
}
