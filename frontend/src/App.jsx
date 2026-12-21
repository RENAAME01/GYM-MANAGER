import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import Attendance from './components/Attendance';
import Members from './components/Members';
import Fees from './components/Fees';
import Plans from './components/Plans';
import Settings from './components/Settings';
import QRScannerModal from './components/QRScannerModal';
import IDCardModal from './components/IDCardModal';
import InvoiceModal from './components/InvoiceModal';
import ExportModal from './components/ExportModal';
import PunchImportModal from './components/PunchImportModal';
import AuthScreen from './components/AuthScreen';
import { getCurrentUser, logoutAccount } from './utils/apiAdapter';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [activeTab, setActiveTab] = useState('attendance');
  const [dashboardData, setDashboardData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [plans, setPlans] = useState([]);

  // Modals state
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [activeIDCardMember, setActiveIDCardMember] = useState(null);
  const [activeInvoicePayment, setActiveInvoicePayment] = useState(null);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isCollectFeeModalOpen, setIsCollectFeeModalOpen] = useState(false);
  const [selectedMemberForFee, setSelectedMemberForFee] = useState(null);
  const [lastScannedCode, setLastScannedCode] = useState(null);
  const [isPunchImportModalOpen, setIsPunchImportModalOpen] = useState(false);
  const [attendanceRefreshKey, setAttendanceRefreshKey] = useState(0);

  // Export Modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportDataType, setExportDataType] = useState('attendance');

  // Fetch initial system settings, dashboard stats and plans
  const fetchGlobalData = async () => {
    try {
      const [dashRes, setRes, plansRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/settings'),
        fetch('/api/plans')
      ]);

      const [dashData, setData, plansData] = await Promise.all([
        dashRes.json(),
        setRes.json(),
        plansRes.json()
      ]);

      setDashboardData(dashData);
      setSettings(setData);
      setPlans(Array.isArray(plansData) ? plansData : []);
    } catch (err) {
      console.error('Initial fetch failed:', err);
    }
  };

  useEffect(() => {
    if (currentUser) fetchGlobalData();
  }, [currentUser]);

  // When tab changes or attendance imports complete, refresh dashboard stats if on dashboard
  useEffect(() => {
    if (currentUser && activeTab === 'dashboard') {
      fetch('/api/dashboard')
        .then(res => res.json())
        .then(data => setDashboardData(data))
        .catch(err => console.error(err));
    }
  }, [currentUser, activeTab, attendanceRefreshKey]);

  const handleLogout = () => {
    logoutAccount();
    setCurrentUser(null);
    setDashboardData(null);
    setSettings(null);
    setPlans([]);
  };

  if (!currentUser) {
    return <AuthScreen onAuthenticated={(user) => setCurrentUser(user)} />;
  }

  const handleScanSuccess = (code) => {
    setLastScannedCode(code);
    setActiveTab('attendance');
  };

  const handleQuickCheckIn = () => {
    setActiveTab('attendance');
  };

  const handleOpenExport = (type = 'attendance') => {
    setExportDataType(type);
    setIsExportModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        onQuickCheckIn={handleQuickCheckIn}
        onOpenExport={() => handleOpenExport('attendance')}
        onOpenPunchImport={() => setIsPunchImportModalOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-8">
        {activeTab === 'dashboard' && (
          <Dashboard
            dashboardData={dashboardData}
            settings={settings}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenAddMember={() => {
              setActiveTab('members');
              setIsAddMemberModalOpen(true);
            }}
            onQuickCheckIn={() => setActiveTab('attendance')}
            onOpenInvoice={(p) => setActiveInvoicePayment(p)}
            onOpenCollectFee={() => {
              setActiveTab('fees');
              setIsCollectFeeModalOpen(true);
            }}
          />
        )}

        {activeTab === 'attendance' && (
          <Attendance
            settings={settings}
            onOpenQRScanner={() => setIsQRScannerOpen(true)}
            onOpenExport={handleOpenExport}
            onOpenPunchImport={() => setIsPunchImportModalOpen(true)}
            refreshTrigger={attendanceRefreshKey}
            lastScannedCode={lastScannedCode}
            clearLastScannedCode={() => setLastScannedCode(null)}
          />
        )}

        {activeTab === 'members' && (
          <Members
            settings={settings}
            plans={plans}
            onOpenIDCard={(m) => setActiveIDCardMember(m)}
            onOpenInvoice={(p) => setActiveInvoicePayment(p)}
            onOpenExport={handleOpenExport}
            isAddModalOpen={isAddMemberModalOpen}
            setIsAddModalOpen={setIsAddMemberModalOpen}
          />
        )}

        {activeTab === 'fees' && (
          <Fees
            settings={settings}
            onOpenInvoice={(p) => setActiveInvoicePayment(p)}
            onOpenExport={handleOpenExport}
            isCollectModalOpen={isCollectFeeModalOpen}
            setIsCollectModalOpen={setIsCollectFeeModalOpen}
            selectedMemberForFee={selectedMemberForFee}
            setSelectedMemberForFee={setSelectedMemberForFee}
          />
        )}

        {activeTab === 'plans' && (
          <Plans
            plans={plans}
            settings={settings}
            onRefreshPlans={fetchGlobalData}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            settings={settings}
            onUpdateSettings={(newSet) => setSettings(newSet)}
          />
        )}
      </main>

      {/* Global Export Modal (CSV / PDF with Range Selection) */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        settings={settings}
        defaultDataType={exportDataType}
      />

      {/* Biometric Punch Machine Import Modal */}
      <PunchImportModal
        isOpen={isPunchImportModalOpen}
        onClose={() => setIsPunchImportModalOpen(false)}
        onImportSuccess={() => setAttendanceRefreshKey(k => k + 1)}
      />

      {/* Global QR Code Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />

      {/* Global ID Card Modal with Printable QR Code */}
      <IDCardModal
        member={activeIDCardMember}
        settings={settings}
        onClose={() => setActiveIDCardMember(null)}
      />

      {/* Global Invoice / Fee Receipt Modal */}
      <InvoiceModal
        payment={activeInvoicePayment}
        settings={settings}
        onClose={() => setActiveInvoicePayment(null)}
      />
    </div>
  );
}
