import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  CreditCard, 
  Eye, 
  AlertTriangle, 
  MessageSquare,
  X
} from 'lucide-react';
import { getLocalTodayDate } from '../utils/dateUtils';

export default function Fees({ 
  settings, 
  onOpenInvoice,
  onOpenExport,
  isCollectModalOpen,
  setIsCollectModalOpen,
  selectedMemberForFee,
  setSelectedMemberForFee
}) {
  const [activeTab, setActiveTab] = useState('dues');
  const [dueMembers, setDueMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const currency = settings?.currency || '₹';

  const fetchData = async () => {
    try {
      setLoading(true);
      const [membersRes, paymentsRes] = await Promise.all([
        fetch('/api/members'),
        fetch('/api/payments')
      ]);
      const membersData = await membersRes.json();
      const paymentsData = await paymentsRes.json();

      setAllMembers(membersData);
      setDueMembers(membersData.filter(m => m.due_amount > 0));
      setPayments(paymentsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalDueAmount = dueMembers.reduce((sum, m) => sum + (m.due_amount || 0), 0);
  const totalCollected = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  const sendWhatsAppReminder = (member) => {
    const cleanPhone = (member.phone || '').replace(/[^0-9]/g, '');
    const intlPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const message = `Hello ${member.name},
This is a friendly reminder that your gym membership fee of ${currency}${member.due_amount} is currently due at ${settings?.gym_name || 'the gym'}.
Please clear your balance at the reception desk or transfer via UPI:
UPI ID: ${settings?.gym_upi || 'Available at gym reception'}

Thank you,
${settings?.gym_name || 'Gym Management'}`;

    window.open(`https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const filteredDues = dueMembers.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) || 
    m.phone.includes(search) || 
    m.member_code.toLowerCase().includes(search.toLowerCase())
  );

  const filteredPayments = payments.filter(p => 
    p.member_name.toLowerCase().includes(search.toLowerCase()) || 
    p.invoice_no.toLowerCase().includes(search.toLowerCase()) || 
    p.member_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      
      {/* Header & KPI Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Fees and Invoices</h2>
          <p className="text-xs text-zinc-400">Track pending balances and payments</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenExport && onOpenExport('payments')}
            className="flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3 py-2 rounded-lg font-medium text-xs sm:text-sm transition-colors"
          >
            <span>Export Report</span>
          </button>

          <button
            onClick={() => {
              setSelectedMemberForFee(null);
              setIsCollectModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Collect Fee</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Pending Dues</span>
            <AlertTriangle className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {currency}{Number(totalDueAmount).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">{dueMembers.length} members pending</div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Collected</span>
            <CreditCard className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {currency}{Number(totalCollected).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">{payments.length} verified transactions</div>
        </div>
      </div>

      {/* Tabs and Search */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
          
          {/* Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('dues')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'dues' ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>Pending Dues ({dueMembers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'invoices' ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>Receipts ({payments.length})</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search member, invoice..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>

        </div>

        {/* Tab 1: Pending Dues */}
        {activeTab === 'dues' && (
          <div className="mt-3">
            {loading ? (
              <div className="text-center py-8 text-zinc-500 text-xs">Loading dues...</div>
            ) : filteredDues.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs">
                All member fees are clear. No pending dues.
              </div>
            ) : (
              <>
                {/* Mobile View */}
                <div className="block sm:hidden space-y-2">
                  {filteredDues.map((m) => (
                    <div key={m.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-semibold text-white text-xs truncate">{m.name}</h4>
                          <span className="text-[11px] text-zinc-400 font-mono">{m.member_code} • {m.phone}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-zinc-500 block">Due:</span>
                          <span className="font-semibold text-white text-xs">{currency}{m.due_amount}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-800 gap-2">
                        <span className="text-[11px] text-zinc-400 truncate">{m.plan_name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => sendWhatsAppReminder(m)}
                            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMemberForFee(m);
                              setIsCollectModalOpen(true);
                            }}
                            className="bg-white text-zinc-950 hover:bg-zinc-200 px-2.5 py-1 rounded text-xs font-semibold"
                          >
                            Collect
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-zinc-400 uppercase border-b border-zinc-800 text-[11px]">
                        <th className="pb-2.5 font-semibold">Member</th>
                        <th className="pb-2.5 font-semibold">Phone</th>
                        <th className="pb-2.5 font-semibold">Plan</th>
                        <th className="pb-2.5 font-semibold">Total Fee</th>
                        <th className="pb-2.5 font-semibold">Paid</th>
                        <th className="pb-2.5 font-semibold">Balance Due</th>
                        <th className="pb-2.5 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredDues.map((m) => (
                        <tr key={m.id} className="hover:bg-zinc-800/40 transition-colors">
                          <td className="py-2.5">
                            <div className="font-semibold text-white">{m.name}</div>
                            <div className="text-[11px] text-zinc-400 font-mono">{m.member_code}</div>
                          </td>
                          <td className="py-2.5 text-zinc-300 font-mono">{m.phone}</td>
                          <td className="py-2.5 text-zinc-300">{m.plan_name}</td>
                          <td className="py-2.5 text-zinc-300">{currency}{m.total_fee}</td>
                          <td className="py-2.5 text-zinc-300">{currency}{m.paid_amount}</td>
                          <td className="py-2.5 font-semibold text-white">
                            {currency}{m.due_amount}
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => sendWhatsAppReminder(m)}
                                className="flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1 rounded text-xs"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedMemberForFee(m);
                                  setIsCollectModalOpen(true);
                                }}
                                className="bg-white text-zinc-950 hover:bg-zinc-200 px-2.5 py-1 rounded text-xs font-semibold"
                              >
                                Collect
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Invoices */}
        {activeTab === 'invoices' && (
          <div className="mt-3">
            {loading ? (
              <div className="text-center py-8 text-zinc-500 text-xs">Loading invoices...</div>
            ) : filteredPayments.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs">No invoice records found.</div>
            ) : (
              <>
                {/* Mobile View */}
                <div className="block sm:hidden space-y-2">
                  {filteredPayments.map((p) => (
                    <div key={p.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-white truncate">{p.member_name}</div>
                        <div className="text-[11px] text-zinc-400 font-mono">#{p.invoice_no} • {p.payment_date}</div>
                        <div className="text-white font-medium mt-0.5">{currency}{p.amount} ({p.payment_mode})</div>
                      </div>
                      <button
                        onClick={() => onOpenInvoice(p)}
                        className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                        title="View Receipt"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-zinc-400 uppercase border-b border-zinc-800 text-[11px]">
                        <th className="pb-2.5 font-semibold">Receipt #</th>
                        <th className="pb-2.5 font-semibold">Member</th>
                        <th className="pb-2.5 font-semibold">Plan</th>
                        <th className="pb-2.5 font-semibold">Date</th>
                        <th className="pb-2.5 font-semibold">Mode</th>
                        <th className="pb-2.5 font-semibold">Amount</th>
                        <th className="pb-2.5 font-semibold text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {filteredPayments.map((p) => (
                        <tr key={p.id} className="hover:bg-zinc-800/40 transition-colors">
                          <td className="py-2.5 font-mono text-zinc-300">
                            {p.invoice_no}
                          </td>
                          <td className="py-2.5">
                            <div className="font-semibold text-white">{p.member_name}</div>
                            <div className="text-[11px] text-zinc-400 font-mono">{p.member_code}</div>
                          </td>
                          <td className="py-2.5 text-zinc-300">{p.plan_name || 'Membership'}</td>
                          <td className="py-2.5 text-zinc-400 font-mono">{p.payment_date}</td>
                          <td className="py-2.5 text-zinc-300">{p.payment_mode}</td>
                          <td className="py-2.5 font-semibold text-white">
                            {currency}{p.amount}
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              onClick={() => onOpenInvoice(p)}
                              className="inline-flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1 rounded text-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Slip</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

      </div>

      {/* Collect Fee Modal */}
      {isCollectModalOpen && (
        <CollectFeeModal
          allMembers={allMembers}
          defaultMember={selectedMemberForFee}
          settings={settings}
          onClose={() => setIsCollectModalOpen(false)}
          onSuccess={(newPayment) => {
            setIsCollectModalOpen(false);
            fetchData();
            if (newPayment) {
              onOpenInvoice(newPayment);
            }
          }}
        />
      )}

    </div>
  );
}

function CollectFeeModal({ allMembers, defaultMember, settings, onClose, onSuccess }) {
  const [memberId, setMemberId] = useState(defaultMember?.id || allMembers[0]?.id || '');
  const [amount, setAmount] = useState(defaultMember?.due_amount || '');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paymentDate, setPaymentDate] = useState(getLocalTodayDate());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!memberId && allMembers.length > 0) {
      const target = defaultMember || allMembers[0];
      setMemberId(target.id);
      if (amount === '' && target.due_amount > 0) {
        setAmount(target.due_amount);
      }
    }
  }, [allMembers, defaultMember]);

  const selectedMember = allMembers.find(m => String(m.id) === String(memberId)) || defaultMember;

  const handleMemberChange = (id) => {
    setMemberId(id);
    const m = allMembers.find(x => String(x.id) === String(id));
    if (m && m.due_amount > 0) {
      setAmount(m.due_amount);
    } else {
      setAmount('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!memberId || !amount || isNaN(numAmt) || numAmt <= 0) {
      return alert('Please select a member and enter a valid positive amount.');
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          member_id: memberId,
          amount: Number(amount),
          payment_mode: paymentMode,
          payment_date: paymentDate,
          notes
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment processing failed.');
      onSuccess(data.payment);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h3 className="font-semibold text-white text-sm sm:text-base">Collect Member Fee</h3>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3">
          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Select Member</label>
            <select
              value={memberId}
              onChange={e => handleMemberChange(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
            >
              {allMembers.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.member_code}) - Due: {settings?.currency || '₹'}{m.due_amount}
                </option>
              ))}
            </select>
          </div>

          {selectedMember && (
            <div className="p-2.5 bg-zinc-950 rounded-lg border border-zinc-800 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">Plan:</span>
                <span className="font-medium text-white">{selectedMember.plan_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Current Due:</span>
                <span className="font-medium text-white">{settings?.currency || '₹'}{selectedMember.due_amount}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">
                Amount ({settings?.currency || '₹'}) *
              </label>
              <input
                type="number"
                required
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={e => setPaymentMode(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI / GPay</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Payment Date</label>
            <input
              type="date"
              value={paymentDate}
              onChange={e => setPaymentDate(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Remarks</label>
            <input
              type="text"
              placeholder="e.g. Monthly installment"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
            />
          </div>

          <div className="pt-3 pb-safe flex justify-end gap-2 border-t border-zinc-800">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs text-zinc-400">Cancel</button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
            >
              {submitting ? 'Processing...' : 'Save and Print Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
