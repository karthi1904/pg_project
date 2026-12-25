import React, { useEffect, useState } from 'react';
import {
  Map,
  Wrench,
  Clock,
  Users,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Star,
  Power,
  Zap,
  Loader2,
  Menu,
  Briefcase,
} from 'lucide-react';
import { api } from '../services/api';
import { ServiceIcon } from '../utils/icons';
import { formatCurrency, STATUS_META } from '../utils/format';

export default function DashboardView({
  user,
  services = [],
  nearbyCount = 0,
  address,
  activeBooking,
  partnerOnline,
  onTogglePartnerOnline,
  partnerActiveJob,
  incomingJob,
  backendOnline,
  onOpenMobileMenu,
  onOpenMap,
  onOpenServices,
  onOpenPartnerPanel,
  onQuickSelectService,
  onSelectBooking,
  onOpenHistory,
}) {
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const isElectrician = user?.role === 'electrician';
  const firstName = user?.name?.split(' ')[0] || 'there';

  useEffect(() => {
    if (!backendOnline) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .getBookings()
      .then((res) => {
        if (!cancelled) setRecentBookings(res.bookings || []);
      })
      .catch(() => {
        if (!cancelled) setRecentBookings([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [backendOnline, activeBooking?.id, activeBooking?.status, partnerActiveJob?.id]);

  const completedCount = recentBookings.filter((b) => b.status === 'completed').length;
  const activeCount = recentBookings.filter(
    (b) => !['completed', 'cancelled'].includes(b.status)
  ).length;
  const currentActive = isElectrician ? partnerActiveJob : activeBooking;

  return (
    <div className="h-full w-full overflow-y-auto volt-scroll bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="md:hidden mt-1 p-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 shadow-sm"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-volt-100 dark:bg-volt-400/15 text-zinc-900 dark:text-volt-300 text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                <Zap className="w-3 h-3 fill-current" />
                {isElectrician ? 'Partner Dashboard' : 'Customer Dashboard'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                Welcome back, {firstName}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-volt-500 shrink-0" />
                <span className="truncate max-w-md">{address || 'Pin location on map'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={onOpenMap}
              className="px-4 py-2.5 rounded-2xl bg-white dark:bg-zinc-900 hover:border-volt-400 border border-zinc-200 dark:border-zinc-800 text-xs font-extrabold text-zinc-900 dark:text-white flex items-center gap-2 shadow-sm transition"
            >
              <Map className="w-4 h-4 text-volt-500" />
              Open Live Map
            </button>
            {isElectrician ? (
              <button
                type="button"
                onClick={onOpenPartnerPanel}
                className="px-4 py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold flex items-center gap-2 shadow-md shadow-volt-400/20 transition"
              >
                <Briefcase className="w-4 h-4" />
                Partner Jobs
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenServices}
                className="px-4 py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold flex items-center gap-2 shadow-md shadow-volt-400/20 transition"
              >
                <Wrench className="w-4 h-4" />
                Book Services
              </button>
            )}
          </div>
        </div>

        {/* Active Booking / Job Alert Banner */}
        {currentActive && (
          <div className="rounded-3xl bg-zinc-950 text-white border border-volt-400/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-volt-400 text-[11px] font-extrabold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-volt-400 animate-pulse" />
                Active {isElectrician ? 'Job' : 'Booking'} • #{currentActive.bookingCode}
              </div>
              <div className="text-base font-extrabold">
                {(STATUS_META[currentActive.status] || STATUS_META.pending).label}
              </div>
              <div className="text-xs text-zinc-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-volt-400" />
                <span className="truncate max-w-md">{currentActive.pickupAddress}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={isElectrician ? onOpenPartnerPanel : onOpenMap}
              className="px-4 py-2.5 rounded-2xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <span>Track on Map</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Incoming job alert for electricians */}
        {isElectrician && incomingJob && (
          <div className="rounded-3xl bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-400 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                New Job Request Incoming!
              </div>
              <div className="text-sm font-bold text-zinc-900 dark:text-white mt-0.5">
                {incomingJob.booking?.pickupAddress} •{' '}
                {formatCurrency(incomingJob.booking?.estimatedTotal || 0)}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenPartnerPanel}
              className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <span>View Request</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isElectrician ? (
            <>
              <button
                type="button"
                onClick={onTogglePartnerOnline}
                className={`text-left p-5 rounded-3xl border transition shadow-sm ${
                  partnerOnline
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-volt-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Availability Status
                  </span>
                  <Power
                    className={`w-4 h-4 ${
                      partnerOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'
                    }`}
                  />
                </div>
                <div
                  className={`text-2xl font-extrabold mt-2 ${
                    partnerOnline ? 'text-emerald-700 dark:text-emerald-300' : 'text-zinc-900 dark:text-white'
                  }`}
                >
                  {partnerOnline ? 'ONLINE' : 'OFFLINE'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Click to toggle status</div>
              </button>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Total Jobs Done
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-volt-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {user?.electrician?.totalJobs ?? completedCount}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Lifetime completed</div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Partner Rating
                  </span>
                  <Star className="w-4 h-4 text-volt-500 fill-volt-400" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {user?.electrician?.rating ?? 4.8}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">
                  {user?.electrician?.experienceYears ?? 3} yrs experience
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Active Requests
                  </span>
                  <Clock className="w-4 h-4 text-volt-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {activeCount}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Assigned or in progress</div>
              </div>
            </>
          ) : (
            <>
              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Nearby Electricians
                  </span>
                  <Users className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {nearbyCount}
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                  Online right now
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Total Bookings
                  </span>
                  <Clock className="w-4 h-4 text-volt-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {recentBookings.length}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">All-time history</div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Completed Jobs
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-volt-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {completedCount}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Successfully finished</div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                    Available Services
                  </span>
                  <Wrench className="w-4 h-4 text-volt-500" />
                </div>
                <div className="text-2xl font-extrabold mt-2 text-zinc-950 dark:text-white">
                  {services.length}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">Fixed upfront pricing</div>
              </div>
            </>
          )}
        </div>

        {/* Quick Book Services Shortcuts (Customer) */}
        {!isElectrician && services.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-zinc-950 dark:text-white">
                Quick Services
              </h2>
              <button
                type="button"
                onClick={onOpenServices}
                className="text-xs font-bold text-volt-600 dark:text-volt-400 hover:underline flex items-center gap-1"
              >
                View all in side menu
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {services.slice(0, 6).map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onQuickSelectService?.(service.id)}
                  className="group text-left p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-volt-400 transition flex items-center gap-3.5 shadow-sm"
                >
                  <div className="w-11 h-11 rounded-2xl bg-zinc-100 dark:bg-zinc-800 group-hover:bg-volt-400 text-zinc-800 dark:text-volt-400 group-hover:text-zinc-950 flex items-center justify-center shrink-0 transition">
                    <ServiceIcon name={service.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                      {service.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {service.category} • ~{service.estimatedDurationMin} min
                    </div>
                  </div>
                  <div className="text-xs font-extrabold text-zinc-950 dark:text-volt-400 shrink-0">
                    {formatCurrency(service.basePrice)}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Recent Bookings */}
        <section className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-zinc-950 dark:text-white">
              Recent Bookings
            </h2>
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs font-bold text-volt-600 dark:text-volt-400 hover:underline"
            >
              See all
            </button>
          </div>

          <div className="p-4">
            {loading ? (
              <div className="py-10 flex items-center justify-center text-xs text-zinc-500 gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-volt-500" />
                Loading recent bookings...
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                  No bookings yet
                </div>
                <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                  {isElectrician
                    ? 'Go online to start receiving electrical job requests from nearby customers.'
                    : 'Open the Live Map or choose Services from the side menu to book your first electrician.'}
                </p>
                <button
                  type="button"
                  onClick={isElectrician ? onOpenPartnerPanel : onOpenMap}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-volt-400 hover:bg-volt-300 text-zinc-950 text-xs font-extrabold transition"
                >
                  <span>{isElectrician ? 'Open Partner Jobs' : 'Open Live Map'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {recentBookings.slice(0, 5).map((b) => {
                  const meta = STATUS_META[b.status] || STATUS_META.pending;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelectBooking?.(b)}
                      className="w-full text-left p-3.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 hover:border-volt-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-zinc-950 dark:text-white">
                            #{b.bookingCode}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500 flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-volt-500 shrink-0" />
                          <span className="truncate">{b.pickupAddress}</span>
                        </div>
                      </div>
                      <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 shrink-0">
                        <span className="text-sm font-extrabold text-zinc-950 dark:text-volt-400">
                          {formatCurrency(b.finalTotal ?? b.estimatedTotal)}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {(b.items || []).length} service(s)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
