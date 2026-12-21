import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, Dumbbell, Phone, Calendar } from 'lucide-react';

export default function IDCardModal({ member, settings, onClose }) {
  if (!member) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
        
        {/* Modal Bar */}
        <div className="flex items-center justify-between p-3.5 border-b border-zinc-800">
          <h3 className="font-semibold text-white text-sm">Member ID Card</h3>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Card Area */}
        <div className="p-4 sm:p-5 flex flex-col items-center overflow-y-auto max-h-[70vh]">
          <div 
            id="printable-area" 
            className="w-full max-w-sm rounded-xl border border-zinc-700 bg-zinc-950 text-white relative p-4"
          >
            {/* Top banner */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white shrink-0">
                  <Dumbbell className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold uppercase text-xs text-white tracking-wide truncate">
                    {settings?.gym_name || 'GYM PASS'}
                  </h4>
                  <p className="text-[9px] text-zinc-400">OFFICIAL MEMBER PASS</p>
                </div>
              </div>
              <span className="text-[9px] font-semibold px-2 py-0.5 rounded border border-zinc-700 text-zinc-300 uppercase shrink-0">
                {member.status}
              </span>
            </div>

            {/* Member Details & QR Code */}
            <div className="flex gap-3 items-center mb-3">
              <div className="p-1.5 bg-white rounded-lg shadow shrink-0 flex flex-col items-center">
                <QRCodeSVG 
                  value={member.member_code} 
                  size={80} 
                  level="H" 
                  includeMargin={false}
                />
                <span className="text-[8px] text-black font-mono font-semibold mt-0.5">SCAN ENTRY</span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-zinc-400 font-mono font-semibold">{member.member_code}</div>
                <h3 className="text-base font-bold text-white truncate">{member.name}</h3>
                <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-zinc-500 shrink-0" />
                  <span>{member.phone}</span>
                </p>
                <div className="mt-1 text-xs bg-zinc-900 rounded p-1 border border-zinc-800">
                  <span className="text-[9px] text-zinc-500 block">PLAN</span>
                  <span className="font-medium text-zinc-200 text-xs truncate block">{member.plan_name}</span>
                </div>
              </div>
            </div>

            {/* Card Footer */}
            <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-400">
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-zinc-500" />
                <span>Valid: <strong className="text-white">{member.end_date}</strong></span>
              </div>
              <div className="text-[10px] text-zinc-500 truncate">
                {settings?.gym_phone || ''}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800 pb-safe flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs text-zinc-400 hover:text-white"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print ID Card</span>
          </button>
        </div>

      </div>
    </div>
  );
}
