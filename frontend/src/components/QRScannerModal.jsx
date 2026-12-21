import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, Camera, AlertCircle } from 'lucide-react';

export default function QRScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let scanner = null;
    let isHandled = false;
    setErrorMsg('');

    try {
      scanner = new Html5QrcodeScanner(
        'reader',
        {
          fps: 10,
          qrbox: { width: 220, height: 220 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true,
        },
        false
      );

      scanner.render(
        (decodedText) => {
          if (isHandled) return;
          isHandled = true;
          Promise.resolve(scanner.clear()).catch(() => {}).finally(() => {
            onScanSuccess(decodedText);
            onClose();
          });
        },
        () => {
          // ignore periodic frame errors
        }
      );
    } catch (err) {
      setErrorMsg('Camera access error. Please grant camera permissions.');
    }

    return () => {
      if (scanner) {
        Promise.resolve(scanner.clear()).catch(() => {});
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-zinc-300" />
            <h3 className="font-semibold text-white text-sm">Scan Member QR Code</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scanner Body */}
        <div className="p-4 bg-zinc-950 flex flex-col items-center pb-safe">
          <div id="reader" className="w-full max-w-[300px] sm:max-w-xs bg-white text-zinc-900 p-2 overflow-hidden rounded-lg"></div>
          
          {errorMsg && (
            <div className="mt-3 p-2.5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-zinc-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <p className="mt-3 text-xs text-zinc-400 text-center">
            Point camera at Member ID card QR code.
          </p>
        </div>

      </div>
    </div>
  );
}
