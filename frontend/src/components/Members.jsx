import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  QrCode, 
  RefreshCw, 
  Edit3, 
  Trash2, 
  CreditCard, 
  Eye, 
  X, 
  Clock
} from 'lucide-react';
import { getLocalTodayDate } from '../utils/dateUtils';

export default function Members({ 
  settings, 
  plans, 
  onOpenIDCard, 
  onOpenInvoice,
  onOpenExport,
  isAddModalOpen,
  setIsAddModalOpen 
}) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals state
  const [editingMember, setEditingMember] = useState(null);
  const [renewingMember, setRenewingMember] = useState(null);
  const [viewingMember, setViewingMember] = useState(null);
  const [memberHistory, setMemberHistory] = useState({ attendance: [], payments: [] });

  const currency = settings?.currency || '₹';

  const fetchMembers = async () => {
    try {
      setLoading(true);
      let url = `/api/members?`;
      if (search) url += `search=${encodeURIComponent(search)}&`;
      if (statusFilter !== 'All') url += `status=${encodeURIComponent(statusFilter)}&`;
      const res = await fetch(url);
      const data = await res.json();
      setMembers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [search, statusFilter]);

  const fetchMemberDetails = async (id) => {
    try {
      const res = await fetch(`/api/members/${id}`);
      const data = await res.json();
      setViewingMember(data.member);
      setMemberHistory({ attendance: data.attendance || [], payments: data.payments || [] });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Are you sure you want to delete member "${member.name}" (${member.member_code})? All associated records will be permanently removed.`)) return;
    try {
      await fetch(`/api/members/${member.id}`, { method: 'DELETE' });
      fetchMembers();
    } catch (err) {
      alert('Delete failed.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Members</h2>
          <p className="text-xs text-zinc-400">Total {members.length} registered</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenExport && onOpenExport('members')}
            className="flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3 py-2 rounded-lg font-medium text-xs sm:text-sm transition-colors"
          >
            <span>Export Members</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-2 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Member</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search Name, Phone, or Code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 focus:border-zinc-600 rounded-lg pl-9 pr-3 py-2 text-white placeholder-zinc-500 text-xs sm:text-sm focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5">
          <Filter className="w-4 h-4 text-zinc-500 shrink-0" />
          <span className="text-xs text-zinc-400">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent text-xs sm:text-sm text-white focus:outline-none flex-1 cursor-pointer"
          >
            <option value="All" className="bg-zinc-900">All</option>
            <option value="Active" className="bg-zinc-900">Active</option>
            <option value="Expired" className="bg-zinc-900">Expired</option>
          </select>
        </div>
      </div>

      {/* Members Container */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden p-3 sm:p-0">
        {loading ? (
          <div className="text-center py-8 text-zinc-500 text-xs">Loading members...</div>
        ) : members.length === 0 ? (
          <div className="text-center py-8 text-zinc-500 text-xs">No members found.</div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="block sm:hidden space-y-2.5">
              {members.map((m) => {
                const isExpired = m.status === 'Expired';
                const isDue = m.due_amount > 0;
                return (
                  <div key={m.id} className="p-3 bg-zinc-950/70 border border-zinc-800 rounded-lg space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0" onClick={() => fetchMemberDetails(m.id)}>
                        <h3 className="font-semibold text-white text-xs truncate">{m.name}</h3>
                        <div className="text-[11px] text-zinc-400 font-mono">{m.member_code}</div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded border border-zinc-700 text-zinc-300">
                        {m.status}
                      </span>
                    </div>

                    <div className="text-xs text-zinc-400 flex flex-wrap gap-x-3 gap-y-0.5">
                      <a href={`tel:${m.phone}`} className="text-zinc-300 font-mono">{m.phone}</a>
                      <div>Plan: <strong className="text-zinc-200">{m.plan_name}</strong></div>
                      <div>Till: <strong className="text-zinc-200">{m.end_date}</strong></div>
                      {isDue ? (
                        <div className="text-zinc-300 font-semibold">Due: {currency}{m.due_amount}</div>
                      ) : (
                        <div className="text-zinc-400">Fully Paid</div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onOpenIDCard(m)}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                          title="ID Card"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => fetchMemberDetails(m.id)}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                          title="Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setRenewingMember(m)}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                          title="Renew"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingMember(m)}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-zinc-950/60 text-zinc-400 uppercase border-b border-zinc-800 text-[11px]">
                    <th className="py-2.5 px-3 font-semibold">Member</th>
                    <th className="py-2.5 px-3 font-semibold">Contact</th>
                    <th className="py-2.5 px-3 font-semibold">Plan & Validity</th>
                    <th className="py-2.5 px-3 font-semibold">Fee Details</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {members.map((m) => {
                    const isDue = m.due_amount > 0;
                    return (
                      <tr key={m.id} className="hover:bg-zinc-800/40 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-white cursor-pointer hover:underline" onClick={() => fetchMemberDetails(m.id)}>
                            {m.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono">{m.member_code} • {m.gender || 'Male'}</div>
                        </td>

                        <td className="py-2.5 px-3 text-zinc-300 font-mono">
                          {m.phone}
                        </td>

                        <td className="py-2.5 px-3 text-zinc-300">
                          <div className="font-medium text-white">{m.plan_name}</div>
                          <div className="text-[11px] text-zinc-400">Valid till {m.end_date}</div>
                        </td>

                        <td className="py-2.5 px-3">
                          <div>Total: {currency}{m.total_fee}</div>
                          {isDue ? (
                            <div className="text-zinc-300 font-semibold">Due: {currency}{m.due_amount}</div>
                          ) : (
                            <div className="text-zinc-500">Fully Paid</div>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="text-[10px] px-2 py-0.5 rounded border border-zinc-700 text-zinc-300">
                            {m.status}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => onOpenIDCard(m)}
                              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                              title="ID Card"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => fetchMemberDetails(m.id)}
                              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                              title="Profile"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setRenewingMember(m)}
                              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                              title="Renew"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingMember(m)}
                              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                              title="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(m)}
                              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

      {/* ---------------- ADD MEMBER MODAL ---------------- */}
      {isAddModalOpen && (
        <AddMemberModal
          plans={plans}
          settings={settings}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            setIsAddModalOpen(false);
            fetchMembers();
          }}
        />
      )}

      {/* ---------------- EDIT MEMBER MODAL ---------------- */}
      {editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSuccess={() => {
            setEditingMember(null);
            fetchMembers();
          }}
        />
      )}

      {/* ---------------- RENEW PLAN MODAL ---------------- */}
      {renewingMember && (
        <RenewModal
          member={renewingMember}
          plans={plans}
          settings={settings}
          onClose={() => setRenewingMember(null)}
          onSuccess={() => {
            setRenewingMember(null);
            fetchMembers();
          }}
        />
      )}

      {/* ---------------- MEMBER PROFILE / HISTORY MODAL ---------------- */}
      {viewingMember && (
        <MemberProfileModal
          member={viewingMember}
          history={memberHistory}
          settings={settings}
          onClose={() => setViewingMember(null)}
          onOpenInvoice={onOpenInvoice}
          onOpenIDCard={onOpenIDCard}
        />
      )}

    </div>
  );
}

// ---------------- SUB-COMPONENTS (Monochrome) ----------------

function AddMemberModal({ plans, settings, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'Male',
    age: '',
    plan_id: plans[0]?.id || '',
    start_date: getLocalTodayDate(),
    paid_now: plans[0]?.amount ?? '',
    payment_mode: 'Cash',
    emergency_contact: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!formData.plan_id && plans.length > 0) {
      setFormData(prev => ({
        ...prev,
        plan_id: plans[0].id,
        paid_now: prev.paid_now === '' ? plans[0].amount : prev.paid_now
      }));
    }
  }, [plans]);

  const handlePlanChange = (planId) => {
    const p = plans.find(x => String(x.id) === String(planId));
    setFormData(prev => ({
      ...prev,
      plan_id: planId,
      paid_now: p ? p.amount : prev.paid_now
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.plan_id) {
      return alert('Name, phone number, and plan are required.');
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to add member');
      }
      onSuccess();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden">
        
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 shrink-0">
          <h3 className="font-semibold text-white text-sm sm:text-base">Register New Member</h3>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="John Doe"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="9876543210"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm focus:border-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Age</label>
              <input
                type="number"
                placeholder="25"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Email</label>
              <input
                type="email"
                placeholder="Optional"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Plan *</label>
                <select
                  value={formData.plan_id}
                  onChange={e => handlePlanChange(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
                >
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.duration_months} mo - {settings?.currency || '₹'}{p.amount})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">
                  Amount Paying ({settings?.currency || '₹'})
                </label>
                <input
                  type="number"
                  value={formData.paid_now}
                  onChange={e => setFormData({ ...formData, paid_now: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Payment Mode</label>
                <select
                  value={formData.payment_mode}
                  onChange={e => setFormData({ ...formData, payment_mode: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI / GPay</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Emergency Contact</label>
              <input
                type="text"
                placeholder="Phone & Relation"
                value={formData.emergency_contact}
                onChange={e => setFormData({ ...formData, emergency_contact: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Notes</label>
              <input
                type="text"
                placeholder="Batch or workout notes"
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="pt-3 pb-safe flex items-center justify-end gap-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
            >
              {submitting ? 'Saving...' : 'Register Member'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

function EditMemberModal({ member, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: member.name,
    phone: member.phone,
    email: member.email || '',
    gender: member.gender || 'Male',
    age: member.age || '',
    emergency_contact: member.emergency_contact || '',
    notes: member.notes || ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch(`/api/members/${member.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Update failed.');
      }
      onSuccess();
    } catch (err) {
      alert(err.message || 'Update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-lg shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h3 className="font-semibold text-white text-sm sm:text-base">Edit Member ({member.member_code})</h3>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Phone</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Age</label>
              <input
                type="number"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Emergency Contact</label>
            <input
              type="text"
              value={formData.emergency_contact}
              onChange={e => setFormData({ ...formData, emergency_contact: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm h-16"
            />
          </div>

          <div className="pt-3 pb-safe flex justify-end gap-2 border-t border-zinc-800">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs text-zinc-400">Cancel</button>
            <button type="submit" disabled={submitting} className="bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RenewModal({ member, plans, settings, onClose, onSuccess }) {
  const [planId, setPlanId] = useState(plans[0]?.id || '');
  const [paidNow, setPaidNow] = useState(plans[0]?.amount ?? '');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!planId && plans.length > 0) {
      setPlanId(plans[0].id);
      setPaidNow(plans[0].amount);
    }
  }, [plans]);

  const handlePlanSelect = (id) => {
    setPlanId(id);
    const p = plans.find(x => String(x.id) === String(id));
    if (p) setPaidNow(p.amount);
  };

  const handleRenew = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch(`/api/members/${member.id}/renew`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: planId,
          paid_now: paidNow,
          payment_mode: paymentMode,
          notes: 'Membership Renewal'
        })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Renewal failed.');
      }
      onSuccess();
    } catch (err) {
      alert(err.message || 'Renewal failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h3 className="font-semibold text-white text-sm sm:text-base">Renew Membership Plan</h3>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleRenew} className="p-4 space-y-3">
          <div className="p-2.5 bg-zinc-950 rounded-lg border border-zinc-800 text-xs">
            <div className="font-semibold text-white">{member.name} ({member.member_code})</div>
            <div className="text-zinc-400 mt-0.5">Valid Till: {member.end_date}</div>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">Choose Plan</label>
            <select
              value={planId}
              onChange={e => handlePlanSelect(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
            >
              {plans.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.duration_months} mo - {settings?.currency || '₹'}{p.amount})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Amount Paying</label>
              <input
                type="number"
                value={paidNow}
                onChange={e => setPaidNow(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1">Mode</label>
              <select
                value={paymentMode}
                onChange={e => setPaymentMode(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-white text-xs sm:text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI / GPay</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="pt-3 pb-safe flex justify-end gap-2 border-t border-zinc-800">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs text-zinc-400">Cancel</button>
            <button type="submit" disabled={submitting} className="bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm">
              {submitting ? 'Processing...' : 'Confirm Renewal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MemberProfileModal({ member, history, settings, onClose, onOpenInvoice, onOpenIDCard }) {
  const [activeTab, setActiveTab] = useState('attendance');
  const currency = settings?.currency || '₹';

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-zinc-800 shrink-0">
          <div className="min-w-0">
            <h3 className="font-semibold text-white text-sm sm:text-base">{member.name}</h3>
            <p className="text-[11px] text-zinc-400 font-mono mt-0.5">{member.member_code} • {member.phone}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenIDCard(member)}
              className="flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-2.5 py-1.5 rounded text-xs font-medium"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>ID Card</span>
            </button>
            <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Member Metrics */}
        <div className="p-3 bg-zinc-950 border-b border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs shrink-0">
          <div>
            <span className="text-zinc-500 block text-[10px]">Plan</span>
            <span className="font-medium text-white truncate block">{member.plan_name}</span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px]">Till</span>
            <span className="font-medium text-white">{member.end_date}</span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px]">Paid</span>
            <span className="font-medium text-zinc-200">{currency}{member.paid_amount}</span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px]">Due</span>
            <span className="font-medium text-white">{currency}{member.due_amount}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-800 px-3 sm:px-4 pt-2 gap-3 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`pb-2 flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'attendance' ? 'border-white text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Attendance ({history.attendance.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`pb-2 flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'payments' ? 'border-white text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Invoices ({history.payments.length})</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 pb-safe">
          {activeTab === 'attendance' ? (
            history.attendance.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">No attendance records found.</p>
            ) : (
              <div className="space-y-1.5">
                {history.attendance.map(a => (
                  <div key={a.id} className="p-2 bg-zinc-950 rounded border border-zinc-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">{a.date}</div>
                      <div className="text-zinc-500 font-mono text-[11px]">{a.check_in_time}</div>
                    </div>
                    <span className="text-[10px] bg-zinc-800 px-2 py-0.5 rounded text-zinc-300 uppercase">
                      {a.method}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            history.payments.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">No payment records found.</p>
            ) : (
              <div className="space-y-1.5">
                {history.payments.map(p => (
                  <div key={p.id} className="p-2 bg-zinc-950 rounded border border-zinc-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">#{p.invoice_no} • {p.plan_name}</div>
                      <div className="text-zinc-400 text-[11px] mt-0.5">{p.payment_date} • {p.payment_mode}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-xs">{currency}{p.amount}</span>
                      <button
                        onClick={() => onOpenInvoice(p)}
                        className="p-1 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300"
                        title="Receipt"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

      </div>
    </div>
  );
}
