import React from 'react';
import {
  Zap,
  LayoutDashboard,
  Map,
  Wrench,
  Clock,
  LogOut,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  X,
  Briefcase,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  servicesDrawerOpen,
  onToggleServicesDrawer,
  partnerPanelOpen,
  onTogglePartnerPanel,
  onOpenHistory,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
  onLogout,
  darkMode,
  onToggleDarkMode,
  backendOnline,
  selectedServiceCount = 0,
  hasActiveBooking = false,
  hasIncomingJob = false,
}) {
  const isElectrician = user?.role === 'electrician';

  const handleNav = (callback) => {
    callback();
    onCloseMobile?.();
  };

  const navItemClass = (active) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold transition group ${
      active
        ? 'bg-volt-400 text-zinc-950 shadow-md shadow-volt-400/20'
        : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-white'
    } ${collapsed ? 'md:justify-center md:px-0' : ''}`;

  const content = (
    <div className="flex flex-col h-full bg-zinc-950 text-white border-r border-zinc-800/90 select-none">
      {/* Brand Header */}
      <div
        className={`h-16 px-4 flex items-center border-b border-zinc-800/80 ${
          collapsed ? 'md:justify-center md:px-2' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-volt-400 text-zinc-950 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5 fill-zinc-950" />
          </div>
          <div className={`min-w-0 ${collapsed ? 'md:hidden' : ''}`}>
            <div className="font-extrabold text-base tracking-tight leading-none">
              Volt<span className="text-volt-400">Go</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-400 font-semibold">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {backendOnline ? 'Live Connected' : 'Demo Mode'}
            </div>
          </div>
        </div>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`hidden md:flex p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition ${
            collapsed ? 'absolute -right-3 top-5 bg-zinc-900 border border-zinc-700 shadow-md z-10' : ''
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto volt-scroll p-3 space-y-1.5">
        <div
          className={`px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 ${
            collapsed ? 'md:hidden' : ''
          }`}
        >
          Menu
        </div>

        {/* Dashboard */}
        <button
          type="button"
          onClick={() => handleNav(() => onSelectTab('dashboard'))}
          className={navItemClass(activeTab === 'dashboard')}
          title="Dashboard"
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span className={collapsed ? 'md:hidden' : 'truncate'}>Dashboard</span>
        </button>

        {/* Live Map (Clean Map-Only View) */}
        <button
          type="button"
          onClick={() => handleNav(() => onSelectTab('map'))}
          className={navItemClass(
            activeTab === 'map' && !servicesDrawerOpen && !partnerPanelOpen
          )}
          title="Live Map"
        >
          <Map className="w-4 h-4 shrink-0" />
          <span className={collapsed ? 'md:hidden' : 'flex-1 text-left truncate'}>Live Map</span>
          {hasActiveBooking && (
            <span
              className={`w-2 h-2 rounded-full ${
                activeTab === 'map' && !servicesDrawerOpen && !partnerPanelOpen
                  ? 'bg-zinc-950'
                  : 'bg-volt-400'
              } animate-pulse ${collapsed ? 'md:hidden' : ''}`}
            />
          )}
        </button>

        {/* Services (Click to open Services side drawer over the map) */}
        <button
          type="button"
          onClick={() => handleNav(onToggleServicesDrawer)}
          className={navItemClass(activeTab === 'map' && servicesDrawerOpen)}
          title="Services"
        >
          <Wrench className="w-4 h-4 shrink-0" />
          <span className={collapsed ? 'md:hidden' : 'flex-1 text-left truncate'}>Services</span>
          {selectedServiceCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'map' && servicesDrawerOpen
                  ? 'bg-zinc-950 text-volt-400'
                  : 'bg-volt-400 text-zinc-950'
              } ${collapsed ? 'md:hidden' : ''}`}
            >
              {selectedServiceCount}
            </span>
          )}
        </button>

        {/* Partner Console (for Electricians, or quick switch) */}
        {isElectrician && (
          <button
            type="button"
            onClick={() => handleNav(onTogglePartnerPanel)}
            className={navItemClass(activeTab === 'map' && partnerPanelOpen)}
            title="Partner Jobs"
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span className={collapsed ? 'md:hidden' : 'flex-1 text-left truncate'}>
              Partner Jobs
            </span>
            {hasIncomingJob && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400 text-zinc-950 animate-pulse ${
                  collapsed ? 'md:hidden' : ''
                }`}
              >
                New
              </span>
            )}
          </button>
        )}

        {/* Booking History */}
        <button
          type="button"
          onClick={() => handleNav(onOpenHistory)}
          className={navItemClass(false)}
          title="My Bookings"
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span className={collapsed ? 'md:hidden' : 'truncate'}>My Bookings</span>
        </button>
      </nav>

      {/* Footer: Theme + User Profile + Logout */}
      <div className="p-3 border-t border-zinc-800/80 space-y-2">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-zinc-300 hover:bg-zinc-800/80 hover:text-white transition ${
            collapsed ? 'md:justify-center md:px-0' : ''
          }`}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-volt-400 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-volt-400 shrink-0" />
          )}
          <span className={collapsed ? 'md:hidden' : ''}>
            {darkMode ? 'Light Theme' : 'Dark Theme'}
          </span>
        </button>

        {user && (
          <div
            className={`flex items-center gap-2.5 p-2 rounded-2xl bg-zinc-900 border border-zinc-800 ${
              collapsed ? 'md:justify-center' : ''
            }`}
          >
            <img
              src={
                user.avatarUrl ||
                `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(
                  user.name
                )}&backgroundColor=facc15&textColor=111827`
              }
              alt={user.name}
              className="w-8 h-8 rounded-xl object-cover shrink-0"
            />
            <div className={`min-w-0 flex-1 ${collapsed ? 'md:hidden' : ''}`}>
              <div className="text-xs font-bold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-zinc-400 capitalize truncate">{user.role}</div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleNav(onLogout)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition ${
            collapsed ? 'md:justify-center md:px-0' : ''
          }`}
          title="Sign Out"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span className={collapsed ? 'md:hidden' : ''}>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block relative z-30 h-full shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {content}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl animate-slide-up">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
