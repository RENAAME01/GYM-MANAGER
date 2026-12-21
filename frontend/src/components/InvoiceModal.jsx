import React from 'react';
import { X, Printer, Send, Dumbbell, CheckCircle2 } from 'lucide-react';

export default function InvoiceModal({ payment, member, settings, onClose }) {
  if (!payment) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const phone = payment.phone || member?.phone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const intlPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const message = `*FEE PAYMENT RECEIPT - ${settings?.gym_name || 'GYM'}*
--------------------------------
*Receipt No:* ${payment.invoice_no}
*Member:* ${payment.member_name} (${payment.member_code})
*Plan:* ${payment.plan_name || 'Gym Membership'}
*Amount Paid:* ${settings?.currency || '₹'}${payment.amount}
*Payment Date:* ${payment.payment_date}
*Payment Mode:* ${payment.payment_mode}
*Status:* Paid (Verified)
--------------------------------
Thank you for your payment!
${settings?.gym_name || 'Gym Management'}
Contact: ${settings?.gym_phone || ''}`;

    const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-lg overflow-hidden shadow-2xl relative max-h-[92vh] flex flex-col">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between p-3.5 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-zinc-300" />
            <h3 className="font-semibold text-white text-sm">Payment Receipt</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1">
          <div 
            id="printable-area" 
            className="bg-white text-zinc-900 rounded-lg p-4 sm:p-5 border border-zinc-300 shadow-sm"
          >
            {/* Header */}
            <div className="flex justify-between items-start border-b border-zinc-200 pb-3 mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded bg-zinc-900 text-white flex items-center justify-center font-bold">
                    <Dumbbell className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">
                    {settings?.gym_name || 'GYM MANAGEMENT'}
                  </h2>
                </div>
                <p className="text-[11px] text-zinc-600 mt-1">{settings?.gym_address || 'Main Market'}</p>
                <p className="text-[11px] text-zinc-600">Phone: {settings?.gym_phone || '9876543210'}</p>
              </div>

              <div className="text-right shrink-0">
                <span className="inline-block bg-zinc-100 text-zinc-800 text-[10px] font-bold px-2 py-0.5 rounded border border-zinc-300 uppercase">
                  PAID
                </span>
                <p className="text-xs font-mono font-semibold text-zinc-800 mt-1">#{payment.invoice_no}</p>
                <p className="text-[10px] text-zinc-500">{payment.payment_date}</p>
              </div>
            </div>

            {/* Member Details */}
            <div className="bg-zinc-50 rounded p-2.5 border border-zinc-200 mb-3 text-xs grid grid-cols-2 gap-2">
              <div>
                <span className="text-zinc-500 block text-[10px]">Member Name:</span>
                <span className="font-semibold text-zinc-900">{payment.member_name}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Member ID:</span>
                <span className="font-mono text-zinc-900">{payment.member_code}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Payment Mode:</span>
                <span className="text-zinc-800">{payment.payment_mode}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Remarks:</span>
                <span className="text-zinc-800 truncate block">{payment.notes || 'Gym Fee'}</span>
              </div>
            </div>

            {/* Table */}
            <table className="w-full text-left text-xs mb-3">
              <thead>
                <tr className="border-b border-zinc-300 text-zinc-600 uppercase text-[10px]">
                  <th className="py-1.5">Description</th>
                  <th className="py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="py-2">
                    <div className="font-semibold text-zinc-900">{payment.plan_name || 'Gym Subscription'}</div>
                    <div className="text-[10px] text-zinc-500">Gym facility and workout access</div>
                  </td>
                  <td className="py-2 text-right font-bold text-zinc-900">
                    {settings?.currency || '₹'}{Number(payment.amount).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-zinc-300">
                  <td className="py-2 font-bold text-zinc-900 text-xs sm:text-sm">Total Received</td>
                  <td className="py-2 text-right font-bold text-zinc-900 text-sm sm:text-base">
                    {settings?.currency || '₹'}{Number(payment.amount).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tfoot>
            </table>

            {/* Signature */}
            <div className="pt-3 border-t border-zinc-200 flex justify-between items-end text-[10px] text-zinc-500">
              <div>
                <p>Fees once paid are non-refundable.</p>
              </div>
              <div className="text-center">
                <div className="w-20 border-b border-zinc-400 mb-1"></div>
                <span>Authorized Signatory</span>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Actions */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800 pb-safe flex items-center justify-between gap-2 shrink-0">
          <button
            onClick={handleWhatsAppShare}
            className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send on WhatsApp</span>
          </button>

          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-1.5 rounded text-xs text-zinc-400 hover:text-white">
              Close
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
