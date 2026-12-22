import React, { useState } from 'react';
import { 
  Dumbbell, 
  LayoutDashboard, 
  UserCheck, 
  Users, 
  Receipt, 
  Sparkles, 
  Settings as SettingsIcon,
  QrCode,
  Menu,
  X,
  Download,
  Upload,
  LogOut,
  Smartphone
} from 'lucide-react';

const isAndroidApp = typeof navigator !== 'undefined' && navigator.userAgent.includes('GymManagerAndroid');

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  settings, 
  onQuickCheckIn, 
  onOpenExport,
  onOpenPunchImport,
  currentUser,
  onLogout
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Main primary tabs visible on top bar
  const primaryTabs = [
    { id: 'attendance', label: 'Attendance', icon: UserCheck },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'fees', label: 'Fees', icon: Receipt },
  ];

  // Secondary/management features hidden inside the slide-out menu
  const menuFeatures = [
    { id: 'dashboard', label: 'Dashboard Overview', desc: 'Summary metrics & charts', icon: LayoutDashboard },
    { id: 'plans', label: 'Membership Plans', desc: 'Manage plan pricing & durations', icon: Sparkles },
    { id: 'punch-import', label: 'Import Punch Data', desc: 'Upload biometric machine CSV/TXT', icon: Upload, action: () => onOpenPunchImport && onOpenPunchImport() },
    { id: 'export', label: 'Download Reports', desc: 'Export records in CSV or PDF', icon: Download, action: () => onOpenExport('attendance') },
    ...(!isAndroidApp ? [{
      id: 'download-apk',
      label: 'Download Android APK',
      desc: 'Install GYM-MANAGER on your phone',
      icon: Smartphone,
      action: () => {
        const a = document.createElement('a');
        a.href = '/gym-manager.apk';
        a.download = 'GYM-MANAGER.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    }] : []),
    { id: 'settings', label: 'Gym Settings', desc: 'Gym name, contact & UPI details', icon: SettingsIcon },
    ...(onLogout ? [{ id: 'logout', label: 'Switch Gym / Sign Out', desc: currentUser?.email || 'Log out of workspace', icon: LogOut, action: () => onLogout() }] : []),
  ];

  const handleSelectFeature = (item) => {
    setIsMenuOpen(false);
    if (item.action) {
      item.action();
    } else {
      setActiveTab(item.id);
    }
  };

  return (
    <>
      {/* Top Clean Bar */}
      <header className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            
            {/* Left: Gym Logo & Name */}
            <div 
              onClick={() => setActiveTab('attendance')} 
              className="flex items-center gap-2.5 cursor-pointer select-none min-w-0"
            >
              <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
                <Dumbbell className="w-4 h-4 text-white" />
              </div>
              <div className="truncate">
                <h1 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white truncate">
                  {settings?.gym_name || 'GYM SYSTEM'}
                </h1>
              </div>
            </div>

            {/* Center: Only Core Daily Tabs (Clean, not complex) */}
            <nav className="hidden sm:flex items-center gap-1.5">
              {primaryTabs.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-zinc-800 text-white font-semibold'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right: Quick Check-in & Hidden Features Menu (☰) */}
            <div className="flex items-center gap-2">
              <button
                onClick={onQuickCheckIn}
                className="flex items-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Check-in</span>
              </button>

              {/* Menu Button that reveals all hidden secondary features */}
              <button
                onClick={() => setIsMenuOpen(true)}
                className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors"
                title="Open Features Menu"
              >
                <Menu className="w-4 h-4" />
                <span className="hidden md:inline">Menu</span>
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Slide-out Menu Drawer for All Secondary Features */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            onClick={() => setIsMenuOpen(false)} 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-xs sm:max-w-sm bg-zinc-900 border-l border-zinc-800 h-full flex flex-col z-10 shadow-2xl">
            
            {/* Drawer Header */}
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white text-sm">System Menu</h3>
                <p className="text-[11px] text-zinc-500">More tools and settings</p>
              </div>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Items List */}
            <div className="p-3 overflow-y-auto flex-1 space-y-1.5">
              
              {/* Primary tabs on mobile view inside drawer */}
              <div className="sm:hidden pb-2 mb-2 border-b border-zinc-800 space-y-1">
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold px-2 block mb-1">
                  Main Sections
                </span>
                {primaryTabs.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectFeature(item)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left text-xs transition-colors ${
                        isActive ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-300 hover:bg-zinc-800/60'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-zinc-400" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Secondary features */}
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold px-2 block mb-1">
                Tools and Configuration
              </span>

              {menuFeatures.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectFeature(item)}
                    className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors border ${
                      isActive 
                        ? 'bg-zinc-800 border-zinc-700 text-white' 
                        : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:bg-zinc-800/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-zinc-800 shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-zinc-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-white">{item.label}</div>
                      <div className="text-[11px] text-zinc-500 mt-0.5 leading-tight">{item.desc}</div>
                    </div>
                  </button>
                );
              })}

            </div>

            {/* Drawer Footer with Gym Info */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 text-[11px] text-zinc-500 space-y-1">
              <div className="font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">
                {settings?.gym_name || 'Gym Management'}
              </div>
              <div>{settings?.gym_phone || ''}</div>
              <div className="text-zinc-600 truncate">{settings?.gym_address || ''}</div>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
