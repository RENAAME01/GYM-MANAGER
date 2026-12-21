import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  QrCode, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  Download,
  Upload
} from 'lucide-react';
import { playSuccessSound, playWarningSound } from '../utils/audio';
import { getLocalTodayDate } from '../utils/dateUtils';

export default function Attendance({ 
  settings, 
  onOpenQRScanner, 
  onOpenExport,
  onOpenPunchImport,
  refreshTrigger,
  lastScannedCode, 
  clearLastScannedCode 
}) {
  const [selectedDate, setSelectedDate] = useState(getLocalTodayDate());
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const currency = settings?.currency || '₹';

  const fetchAttendance = async (date) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/attendance?date=${date}`);
      const data = await res.json();
      setRecords(data);
    } catch (err) {
      console.error('Fetch attendance error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance(selectedDate);
  }, [selectedDate, refreshTrigger]);

  useEffect(() => {
    if (lastScannedCode) {
      handleCheckIn(lastScannedCode, 'QR_SCAN');
      clearLastScannedCode();
    }
  }, [lastScannedCode]);

  const handleCheckIn = async (identifier, method = 'Manual') => {
    const val = (identifier || searchInput).trim();
    if (!val) return;

    try {
      setCheckingIn(true);
      setFeedback(null);

      const res = await fetch('/api/attendance/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: val, method })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.alreadyMarked) {
          playWarningSound();
          setFeedback({
            type: 'warning',
            message: data.error,
            member: data.member
          });
        } else {
          playWarningSound();
          setFeedback({
            type: 'error',
            message: data.error || 'Check-in failed.'
          });
        }
        return;
      }

      if (data.warnings?.isExpired || data.warnings?.isFeeDue) {
        playWarningSound();
        setFeedback({
          type: 'warning',
          message: `Present marked for ${data.member.name}. Member notices:`,
          member: data.member,
          warnings: data.warnings
        });
      } else {
        playSuccessSound();
        setFeedback({
          type: 'success',
          message: `Present marked for ${data.member.name} (${data.member.member_code}) at ${data.attendance.check_in_time}`,
          member: data.member
        });
      }

      setSearchInput('');
      fetchAttendance(selectedDate);
    } catch (err) {
      playWarningSound();
      setFeedback({ type: 'error', message: 'Network error occurred during check-in.' });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove the attendance record for ${name}?`)) return;
    try {
      await fetch(`/api/attendance/${id}`, { method: 'DELETE' });
      fetchAttendance(selectedDate);
    } catch (err) {
      alert('Delete failed.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      
      {/* Simple Search & Check-in Box */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
        <div className="max-w-2xl mx-auto">
          <div className="mb-3">
            <h2 className="text-base sm:text-lg font-bold text-white">Member Check-in</h2>
            <p className="text-xs text-zinc-400">
              Enter Member Code, Phone number, or scan QR code.
            </p>
          </div>

          <form 
            onSubmit={(e) => { e.preventDefault(); handleCheckIn(); }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Member Code or Phone number..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-zinc-500 rounded-lg pl-9 pr-3 py-2 text-white placeholder-zinc-500 text-xs sm:text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={checkingIn}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>{checkingIn ? 'Checking...' : 'Check-in'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenQRScanner}
                className="flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR</span>
              </button>
            </div>
          </form>

          {/* Feedback Alerts - Minimal Monochrome */}
          {feedback && (
            <div className="mt-3 p-3 rounded-lg border border-zinc-700 bg-zinc-950 text-zinc-200 text-xs flex items-start gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-white mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-zinc-400 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-white">{feedback.message}</div>
                {feedback.warnings && (
                  <ul className="mt-1 list-disc list-inside text-zinc-400 text-[11px] space-y-0.5">
                    {feedback.warnings.isExpired && (
                      <li>Membership expired on {feedback.warnings.endDate}. Renewal required.</li>
                    )}
                    {feedback.warnings.isFeeDue && (
                      <li>Fee balance pending: {currency}{feedback.warnings.dueAmount}</li>
                    )}
                  </ul>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Attendance History Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">Log Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            <span className="text-xs text-zinc-400">
              Total: <strong className="text-white">{records.length}</strong>
            </span>
            <button
              onClick={() => onOpenPunchImport && onOpenPunchImport()}
              className="flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-2.5 py-1 rounded text-xs font-medium"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Punch</span>
            </button>
            <button
              onClick={() => onOpenExport && onOpenExport('attendance')}
              className="flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-2.5 py-1 rounded text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export (CSV / PDF)</span>
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-8 text-zinc-500 text-xs">Loading attendance records...</div>
        ) : records.length === 0 ? (
          <div className="text-center py-8 text-zinc-500 text-xs">
            No attendance records found for {selectedDate}.
          </div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="block sm:hidden divide-y divide-zinc-800/80 mt-2">
              {records.map((r) => {
                const isDue = r.due_amount > 0;
                const isExpired = r.member_status === 'Expired';
                return (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-white text-xs truncate">{r.member_name}</div>
                      <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                        {r.member_code} • {r.check_in_time}
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        <span className="text-[9px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-300 font-mono uppercase">
                          {r.method}
                        </span>
                        {isExpired ? (
                          <span className="text-[9px] border border-zinc-700 px-1.5 py-0.5 rounded text-zinc-400">
                            Expired
                          </span>
                        ) : isDue ? (
                          <span className="text-[9px] border border-zinc-700 px-1.5 py-0.5 rounded text-zinc-300">
                            Due: {currency}{r.due_amount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    
                    <button
                      onClick={() => handleDelete(r.id, r.member_name)}
                      className="p-1.5 rounded text-zinc-500 hover:text-white"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-zinc-400 uppercase border-b border-zinc-800 text-[11px]">
                    <th className="pb-2.5 font-semibold">Member</th>
                    <th className="pb-2.5 font-semibold">Phone</th>
                    <th className="pb-2.5 font-semibold">Check-in Time</th>
                    <th className="pb-2.5 font-semibold">Method</th>
                    <th className="pb-2.5 font-semibold">Plan / Status</th>
                    <th className="pb-2.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {records.map((r) => {
                    const isDue = r.due_amount > 0;
                    const isExpired = r.member_status === 'Expired';
                    return (
                      <tr key={r.id} className="hover:bg-zinc-800/40 transition-colors">
                        <td className="py-2.5">
                          <div className="font-medium text-white">{r.member_name}</div>
                          <div className="text-[11px] text-zinc-400 font-mono">{r.member_code}</div>
                        </td>
                        <td className="py-2.5 text-zinc-400 font-mono">
                          {r.phone || 'N/A'}
                        </td>
                        <td className="py-2.5 font-mono text-zinc-300">
                          {r.check_in_time}
                        </td>
                        <td className="py-2.5">
                          <span className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded font-mono">
                            {r.method}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <div className="text-zinc-300">{r.plan_name}</div>
                          {isExpired ? (
                            <span className="text-[10px] text-zinc-400 border border-zinc-700 px-1 rounded">
                              Expired ({r.end_date})
                            </span>
                          ) : isDue ? (
                            <span className="text-[10px] text-zinc-300 border border-zinc-700 px-1 rounded">
                              Due: {currency}{r.due_amount}
                            </span>
                          ) : (
                            <span className="text-[10px] text-zinc-400">
                              Valid: {r.end_date}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleDelete(r.id, r.member_name)}
                            className="p-1.5 rounded text-zinc-500 hover:text-white"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

      </div>

    </div>
  );
}
