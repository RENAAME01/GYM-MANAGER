import React, { useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  FileText, 
  Users, 
  UserCheck, 
  CreditCard
} from 'lucide-react';
import { downloadCSV, downloadPDF } from '../utils/exportUtils';
import { formatLocalDate } from '../utils/dateUtils';

export default function ExportModal({ isOpen, onClose, settings, defaultDataType = 'attendance' }) {
  const [dataType, setDataType] = useState(defaultDataType); // 'attendance' | 'payments' | 'members'
  const [rangeType, setRangeType] = useState('month'); // 'all' | 'today' | 'week' | 'month' | 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewCount, setPreviewCount] = useState(null);

  const currency = settings?.currency || '₹';

  // Sync dataType when modal opens from different tabs (Members, Fees, Attendance)
  useEffect(() => {
    if (isOpen) {
      setDataType(defaultDataType);
    }
  }, [isOpen, defaultDataType]);

  // Set default dates based on rangeType
  useEffect(() => {
    const today = new Date();
    const formatDate = (d) => formatLocalDate(d);

    if (rangeType === 'today') {
      const t = formatDate(today);
      setStartDate(t);
      setEndDate(t);
    } else if (rangeType === 'week') {
      const past7 = new Date(today);
      past7.setDate(today.getDate() - 7);
      setStartDate(formatDate(past7));
      setEndDate(formatDate(today));
    } else if (rangeType === 'month') {
      const past30 = new Date(today);
      past30.setDate(today.getDate() - 30);
      setStartDate(formatDate(past30));
      setEndDate(formatDate(today));
    } else if (rangeType === 'all') {
      setStartDate('');
      setEndDate('');
    }
  }, [rangeType]);

  // Fetch count preview when filters change
  useEffect(() => {
    if (!isOpen) return;
    fetchFilteredData(false);
  }, [isOpen, dataType, startDate, endDate, rangeType]);

  const fetchFilteredData = async (returnAll = true) => {
    try {
      setLoading(true);
      let url = '';
      const params = new URLSearchParams();

      if (rangeType !== 'all' && startDate && endDate) {
        params.append('startDate', startDate);
        params.append('endDate', endDate);
      }

      if (dataType === 'attendance') {
        url = `/api/attendance?${params.toString()}`;
      } else if (dataType === 'payments') {
        url = `/api/payments?${params.toString()}`;
      } else if (dataType === 'members') {
        url = `/api/members?${params.toString()}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      setPreviewCount(Array.isArray(data) ? data.length : 0);
      if (returnAll) return data;
    } catch (err) {
      console.error(err);
      if (returnAll) return [];
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    const records = await fetchFilteredData(true);
    if (!records || records.length === 0) {
      return alert('No records found for the selected time duration.');
    }

    const dateLabel = rangeType === 'all' ? 'All_Time' : `${startDate}_to_${endDate}`;

    if (dataType === 'attendance') {
      const headers = ['Member Code', 'Name', 'Phone', 'Date', 'Time', 'Method', 'Status', 'Due Fee'];
      const rows = records.map(r => [
        r.member_code,
        r.member_name,
        r.phone || 'N/A',
        r.date,
        r.check_in_time,
        r.method || 'Manual',
        r.member_status || 'Active',
        r.due_amount || 0
      ]);
      downloadCSV(`Gym_Attendance_${dateLabel}`, headers, rows);
    } else if (dataType === 'payments') {
      const headers = ['Invoice No', 'Member Code', 'Member Name', 'Phone', 'Plan', 'Payment Date', 'Payment Mode', 'Amount', 'Notes'];
      const rows = records.map(p => [
        p.invoice_no,
        p.member_code,
        p.member_name,
        p.phone || 'N/A',
        p.plan_name || 'Membership',
        p.payment_date,
        p.payment_mode,
        p.amount,
        p.notes || ''
      ]);
      downloadCSV(`Gym_Payments_${dateLabel}`, headers, rows);
    } else if (dataType === 'members') {
      const headers = ['Member Code', 'Name', 'Phone', 'Email', 'Gender', 'Age', 'Plan', 'Start Date', 'End Date', 'Total Fee', 'Paid Amount', 'Due Amount', 'Status', 'Emergency Contact'];
      const rows = records.map(m => [
        m.member_code,
        m.name,
        m.phone,
        m.email || '',
        m.gender || 'Male',
        m.age || '',
        m.plan_name,
        m.start_date,
        m.end_date,
        m.total_fee,
        m.paid_amount,
        m.due_amount,
        m.status,
        m.emergency_contact || ''
      ]);
      downloadCSV(`Gym_Members_${dateLabel}`, headers, rows);
    }
  };

  const handleExportPDF = async () => {
    const records = await fetchFilteredData(true);
    if (!records || records.length === 0) {
      return alert('No records found for the selected time duration.');
    }

    const dateLabel = rangeType === 'all' ? 'All Time Records' : `Period: ${startDate} to ${endDate}`;
    const fileDateLabel = rangeType === 'all' ? 'All_Time' : `${startDate}_to_${endDate}`;

    if (dataType === 'attendance') {
      const headers = ['Code', 'Member Name', 'Phone', 'Date', 'Time', 'Method', 'Status'];
      const data = records.map(r => [
        r.member_code,
        r.member_name,
        r.phone || '-',
        r.date,
        r.check_in_time,
        r.method || 'Manual',
        r.member_status || 'Active'
      ]);
      downloadPDF({
        title: 'ATTENDANCE REPORT',
        subtitle: dateLabel,
        filename: `Gym_Attendance_${fileDateLabel}`,
        headers,
        data,
        settings,
        summary: [
          `Total Attendance Entries: ${records.length}`,
          `Report Period: ${rangeType === 'all' ? 'Complete History' : `${startDate} to ${endDate}`}`
        ]
      });
    } else if (dataType === 'payments') {
      const totalAmount = records.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const headers = ['Receipt #', 'Member Code', 'Name', 'Plan', 'Date', 'Mode', 'Amount'];
      const data = records.map(p => [
        p.invoice_no,
        p.member_code,
        p.member_name,
        p.plan_name || 'Gym',
        p.payment_date,
        p.payment_mode,
        `${currency}${Number(p.amount).toLocaleString('en-IN')}`
      ]);
      downloadPDF({
        title: 'PAYMENT AND REVENUE REPORT',
        subtitle: dateLabel,
        filename: `Gym_Payments_${fileDateLabel}`,
        headers,
        data,
        settings,
        summary: [
          `Total Transactions: ${records.length}`,
          `Total Revenue Collected: ${currency}${totalAmount.toLocaleString('en-IN')}`,
          `Period: ${rangeType === 'all' ? 'All Time' : `${startDate} to ${endDate}`}`
        ]
      });
    } else if (dataType === 'members') {
      const activeCount = records.filter(m => m.status === 'Active').length;
      const totalDue = records.reduce((sum, m) => sum + Number(m.due_amount || 0), 0);
      const headers = ['Code', 'Member Name', 'Phone', 'Plan', 'Valid Till', 'Status', 'Due Fee'];
      const data = records.map(m => [
        m.member_code,
        m.name,
        m.phone,
        m.plan_name,
        m.end_date,
        m.status,
        m.due_amount > 0 ? `${currency}${m.due_amount}` : 'Paid'
      ]);
      downloadPDF({
        title: 'MEMBER DIRECTORY REPORT',
        subtitle: dateLabel,
        filename: `Gym_Members_${fileDateLabel}`,
        headers,
        data,
        settings,
        summary: [
          `Total Members: ${records.length}`,
          `Active: ${activeCount}`,
          `Total Outstanding Dues: ${currency}${totalDue.toLocaleString('en-IN')}`
        ]
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-lg shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div>
            <h3 className="font-semibold text-white text-sm sm:text-base">Download Data and Reports</h3>
            <p className="text-xs text-zinc-400">Export records in CSV (Excel) or PDF format</p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 text-xs">
          
          {/* Step 1: Select Data Type */}
          <div>
            <label className="text-zinc-400 font-medium block mb-1.5 uppercase text-[10px] tracking-wider">
              1. Select Data Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDataType('attendance')}
                className={`p-2.5 rounded-lg border text-left transition-colors ${
                  dataType === 'attendance'
                    ? 'bg-zinc-800 border-zinc-500 text-white font-semibold'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-4 h-4 mb-1 text-zinc-400" />
                <div className="text-xs leading-tight">Attendance</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">Check-in logs</div>
              </button>

              <button
                type="button"
                onClick={() => setDataType('payments')}
                className={`p-2.5 rounded-lg border text-left transition-colors ${
                  dataType === 'payments'
                    ? 'bg-zinc-800 border-zinc-500 text-white font-semibold'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <CreditCard className="w-4 h-4 mb-1 text-zinc-400" />
                <div className="text-xs leading-tight">Payments</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">Fees & revenue</div>
              </button>

              <button
                type="button"
                onClick={() => setDataType('members')}
                className={`p-2.5 rounded-lg border text-left transition-colors ${
                  dataType === 'members'
                    ? 'bg-zinc-800 border-zinc-500 text-white font-semibold'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 mb-1 text-zinc-400" />
                <div className="text-xs leading-tight">Members</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">Directory & plans</div>
              </button>
            </div>
          </div>

          {/* Step 2: Time Duration / Range */}
          <div>
            <label className="text-zinc-400 font-medium block mb-1.5 uppercase text-[10px] tracking-wider">
              2. Select Time Duration
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 mb-2.5">
              {[
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'Last 7 Days' },
                { id: 'month', label: 'Last 30 Days' },
                { id: 'custom', label: 'Custom Range' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRangeType(opt.id)}
                  className={`py-1.5 px-2 rounded-lg border text-center transition-colors text-[11px] ${
                    rangeType === opt.id
                      ? 'bg-zinc-800 border-zinc-600 text-white font-medium'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Custom Range Inputs */}
            {rangeType !== 'all' && (
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-zinc-950 rounded-lg border border-zinc-800">
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-0.5">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setRangeType('custom');
                      setStartDate(e.target.value);
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-0.5">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setRangeType('custom');
                      setEndDate(e.target.value);
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Record Count Preview */}
          <div className="p-2.5 bg-zinc-950 rounded-lg border border-zinc-800 flex items-center justify-between">
            <span className="text-zinc-400">Records matching duration:</span>
            <span className="font-semibold text-white">
              {loading ? 'Counting...' : `${previewCount ?? 0} records`}
            </span>
          </div>

          {/* Step 3: Download Buttons */}
          <div className="pt-2 border-t border-zinc-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={loading || previewCount === 0}
              className="flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white py-2.5 rounded-lg font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV (Excel)</span>
            </button>

            <button
              type="button"
              onClick={handleExportPDF}
              disabled={loading || previewCount === 0}
              className="flex items-center justify-center gap-1.5 bg-white hover:bg-zinc-200 disabled:opacity-50 text-zinc-950 py-2.5 rounded-lg font-semibold transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Download PDF Report</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
