import React from 'react';
import { 
  Users, 
  UserCheck, 
  Receipt, 
  TrendingUp, 
  AlertTriangle, 
  Clock, 
  ArrowRight, 
  MessageSquare, 
  Eye, 
  UserPlus
} from 'lucide-react';

export default function Dashboard({ 
  dashboardData, 
  settings, 
  onNavigate, 
  onOpenAddMember, 
  onQuickCheckIn,
  onOpenInvoice,
  onOpenCollectFee
}) {
  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-zinc-500 border-t-white"></div>
      </div>
    );
  }

  const {
    totalMembers,
    activeMembers,
    expiredMembers,
    feeDueMembers,
    todayAttendance,
    totalDue,
    monthlyRevenue,
    recentAttendance = [],
    recentPayments = [],
    expiringSoon = [],
    today
  } = dashboardData;

  const currency = settings?.currency || '₹';

  const sendWhatsAppRenewalAlert = (member) => {
    const cleanPhone = (member.phone || '').replace(/[^0-9]/g, '');
    const intlPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    
    const message = `Hello ${member.name},
Your gym membership plan (${member.plan_name}) will expire on ${member.end_date}.
Please renew your membership on time to ensure uninterrupted access.
Thank you,
${settings?.gym_name || 'Gym Management'}`;

    window.open(`https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      
      {/* Clean Minimal Header (No distractions) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Dashboard</h2>
          <p className="text-xs text-zinc-400">Overview for {today}</p>
        </div>

        {/* Action Buttons in clean gray & white */}
        <div className="flex items-center gap-2">
          <button
            onClick={onQuickCheckIn}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>
          <button
            onClick={onOpenAddMember}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <UserPlus className="w-4 h-4 text-zinc-400" />
            <span>New Member</span>
          </button>
          <button
            onClick={onOpenCollectFee}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <Receipt className="w-4 h-4 text-zinc-400" />
            <span>Collect Fee</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards - Clean Monochrome */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* Active Members */}
        <div 
          onClick={() => onNavigate('members')}
          className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Active Members</span>
            <Users className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{activeMembers}</div>
          <div className="mt-1 text-[11px] text-zinc-500">{totalMembers} total registered</div>
        </div>

        {/* Today's Attendance */}
        <div 
          onClick={() => onNavigate('attendance')}
          className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Today Present</span>
            <UserCheck className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{todayAttendance}</div>
          <div className="mt-1 text-[11px] text-zinc-500">check-ins recorded today</div>
        </div>

        {/* Fees Due */}
        <div 
          onClick={() => onNavigate('fees')}
          className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Pending Dues</span>
            <AlertTriangle className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {currency}{Number(totalDue).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">{feeDueMembers} members pending</div>
        </div>

        {/* Monthly Revenue */}
        <div 
          onClick={() => onNavigate('fees')}
          className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Month Revenue</span>
            <TrendingUp className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {currency}{Number(monthlyRevenue).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Total collected this month</div>
        </div>

      </div>

      {/* Main Grid: Today's Check-ins + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left Column: Today's Check-ins */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-zinc-400" />
              <h3 className="font-semibold text-white text-sm">Today's Attendance</h3>
            </div>
            <button
              onClick={() => onNavigate('attendance')}
              className="text-xs text-zinc-400 hover:text-white font-medium flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {recentAttendance.length === 0 ? (
            <div className="text-center py-10 text-zinc-500">
              <p className="text-xs font-medium">No check-ins recorded today.</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {recentAttendance.map((rec) => {
                const isDue = rec.due_amount > 0;
                const isExpired = rec.member_status === 'Expired';
                return (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">{rec.member_name}</div>
                      <div className="text-[11px] text-zinc-500 font-mono">{rec.member_code} • {rec.check_in_time}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded font-mono">
                        {rec.method}
                      </span>
                      {isExpired ? (
                        <span className="text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded">
                          Expired
                        </span>
                      ) : isDue ? (
                        <span className="text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded">
                          Due: {currency}{rec.due_amount}
                        </span>
                      ) : (
                        <span className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Expiring soon & Recent Payments */}
        <div className="space-y-4">
          
          {/* Expiring Soon */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
              <h4 className="font-semibold text-white text-xs">Expiring Soon (7 Days)</h4>
              <span className="text-[11px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded font-semibold">
                {expiringSoon.length}
              </span>
            </div>

            {expiringSoon.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">No memberships expiring soon.</p>
            ) : (
              <div className="space-y-2">
                {expiringSoon.map((m) => (
                  <div key={m.id} className="p-2 bg-zinc-950/60 rounded-lg border border-zinc-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">{m.name}</div>
                      <div className="text-[11px] text-zinc-400">Ends: {m.end_date}</div>
                    </div>
                    <button
                      onClick={() => sendWhatsAppRenewalAlert(m)}
                      className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs font-medium flex items-center gap-1"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Alert</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Payments */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
              <h4 className="font-semibold text-white text-xs">Recent Payments</h4>
              <button 
                onClick={() => onNavigate('fees')}
                className="text-xs text-zinc-400 hover:text-white"
              >
                View all
              </button>
            </div>

            {recentPayments.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">No payments recorded.</p>
            ) : (
              <div className="space-y-2">
                {recentPayments.slice(0, 4).map((p) => (
                  <div key={p.id} className="p-2 bg-zinc-950/60 rounded-lg border border-zinc-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">{p.member_name}</div>
                      <div className="text-[10px] text-zinc-400">{p.payment_date} • {p.payment_mode}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{currency}{p.amount}</span>
                      <button
                        onClick={() => onOpenInvoice(p)}
                        className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                        title="View Receipt"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
