import React, { useState, useEffect } from 'react';
import { X, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import { downloadCSV } from '../utils/exportUtils';
import { getLocalTodayDate } from '../utils/dateUtils';

// Parse CSV or Tab-separated lines cleanly
function parseLines(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return { headers: [], rows: [] };

  // Detect delimiter: tab, semicolon, or comma
  const firstLine = lines[0];
  let delimiter = ',';
  if (firstLine.includes('\t')) delimiter = '\t';
  else if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';

  const splitRow = (line) => {
    if (delimiter !== ',') {
      return line.split(delimiter).map(c => c.trim().replace(/^"|"$/g, ''));
    }
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const parsed = lines.map(splitRow);
  const firstRow = parsed[0];

  // Check if first row looks like a header using common column keywords
  const looksLikeHeader = firstRow.some(cell =>
    /\b(id|code|enroll|user|member|date|time|timestamp|punch|name|mode|status)\b/i.test(cell) &&
    !/^GYM-\d+/i.test(cell)
  );

  if (looksLikeHeader) {
    return {
      headers: firstRow,
      rows: parsed.slice(1)
    };
  } else {
    // Raw biometric .dat/.txt without header row
    return {
      headers: firstRow.map((_, idx) => `Column ${idx + 1}`),
      rows: parsed
    };
  }
}

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

// Normalize date strings (YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY, DD-MM-YYYY, DD-MMM-YYYY) -> YYYY-MM-DD
function normalizeDate(rawDate) {
  if (!rawDate) return '';
  const str = rawDate.trim().split(' ')[0];

  // YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymdMatch) {
    const [, y, m, d] = ymdMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD-MMM-YYYY (e.g. 25-Nov-2026)
  const dMonYMatch = str.match(/^(\d{1,2})[\/\-]([A-Za-z]{3})[\/\-](\d{4})$/);
  if (dMonYMatch) {
    const [, d, mon, y] = dMonYMatch;
    const m = MONTH_MAP[mon.toLowerCase()];
    if (m) return `${y}-${m}-${d.padStart(2, '0')}`;
  }

  return '';
}

// Normalize time string (extract HH:MM AM/PM)
function normalizeTime(rawTime, combinedDateTime) {
  let timePart = (rawTime || '').trim();
  if (!timePart && combinedDateTime && combinedDateTime.includes(' ')) {
    timePart = combinedDateTime.split(' ').slice(1).join(' ').trim();
  }
  if (!timePart) return '08:00 AM';

  // If already AM/PM
  if (/(AM|PM)$/i.test(timePart)) {
    return timePart.toUpperCase();
  }

  // Convert 24h HH:MM(:SS) to 12h AM/PM
  const match = timePart.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match) {
    let hour = parseInt(match[1], 10);
    const min = match[2];
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${String(hour).padStart(2, '0')}:${min} ${ampm}`;
  }
  return timePart;
}

export default function PunchImportModal({ isOpen, onClose, onImportSuccess }) {
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);

  // Column index mapping
  const [idCol, setIdCol] = useState(0);
  const [dateCol, setDateCol] = useState(1);
  const [timeCol, setTimeCol] = useState(-1); // -1 means extract from dateCol if combined

  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setFileName('');
      setHeaders([]);
      setRows([]);
      setResult(null);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setResult(null);
    setError('');

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target.result;
        const { headers: h, rows: r } = parseLines(text);
        if (r.length === 0) {
          setError('The uploaded file appears to be empty.');
          return;
        }
        setHeaders(h);
        setRows(r);

        // Smart auto-mapping
        const lowerH = h.map(x => x.toLowerCase());
        const foundId = lowerH.findIndex(x => x.includes('id') || x.includes('code') || x.includes('enroll') || x.includes('user') || x.includes('phone'));
        const foundDate = lowerH.findIndex(x => x.includes('date') || x.includes('timestamp') || x.includes('punch'));
        const foundTime = lowerH.findIndex(x => x === 'time' || x.includes('check-in') || x.includes('in time') || (x.includes('time') && !x.includes('date')));

        setIdCol(foundId >= 0 ? foundId : 0);
        setDateCol(foundDate >= 0 ? foundDate : (h.length > 1 ? 1 : 0));
        setTimeCol(foundTime >= 0 ? foundTime : (h.length > 2 && !lowerH[foundDate]?.includes('time') ? 2 : -1));
      } catch (err) {
        setError('Could not parse file. Please ensure it is a valid CSV or TXT log.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const getMappedRecords = () => {
    return rows.map(row => {
      const identifier = row[idCol] || '';
      const rawDate = row[dateCol] || '';
      const rawTime = timeCol >= 0 ? row[timeCol] : '';

      return {
        identifier: identifier.trim(),
        date: normalizeDate(rawDate),
        time: normalizeTime(rawTime, rawDate),
        method: 'PUNCH_MACHINE'
      };
    }).filter(rec => rec.identifier && rec.date);
  };

  const handleImport = async () => {
    const mapped = getMappedRecords();
    if (mapped.length === 0) {
      setError('No valid records could be parsed. Please check your column mapping.');
      return;
    }

    try {
      setImporting(true);
      setError('');
      const res = await fetch('/api/attendance/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: mapped })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');

      setResult(data);
      if (data.importedCount > 0 && onImportSuccess) {
        onImportSuccess();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = () => {
    const today = getLocalTodayDate();
    downloadCSV(
      'Sample_Punch_Machine_Log',
      ['Enroll ID', 'Date', 'Time'],
      [
        ['GYM-101', today, '07:15 AM'],
        ['GYM-102', today, '08:05 AM'],
        ['103', today, '18:30']
      ]
    );
  };

  const previewRecords = rows.length > 0 ? getMappedRecords().slice(0, 5) : [];
  const validTotal = rows.length > 0 ? getMappedRecords().length : 0;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 shrink-0">
          <div>
            <h3 className="font-semibold text-white text-sm sm:text-base">Import Punch Machine Attendance</h3>
            <p className="text-xs text-zinc-400">Upload biometric CSV or TXT logs exported from your device</p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          
          {/* Step 1: Upload Box & Sample */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-zinc-800">
            <span className="text-zinc-400">Supports eSSL, ZKTeco, Realtime, BioMax CSV/TXT logs</span>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="flex items-center gap-1 text-zinc-300 hover:text-white underline font-medium self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Sample CSV</span>
            </button>
          </div>

          <label className="block border border-dashed border-zinc-700 hover:border-zinc-500 rounded-xl p-5 text-center cursor-pointer bg-zinc-950/60 transition-colors">
            <Upload className="w-6 h-6 mx-auto text-zinc-400 mb-2" />
            <div className="font-medium text-white text-sm">
              {fileName ? fileName : 'Click to select Punch Machine CSV / TXT file'}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              {rows.length > 0 ? `${rows.length} rows detected (${validTotal} valid punch entries)` : 'Supports .csv, .txt, .dat'}
            </div>
            <input
              type="file"
              accept=".csv,.txt,.dat"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {/* Column Mapping */}
          {headers.length > 0 && !result && (
            <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg space-y-3">
              <div className="font-semibold text-zinc-300 uppercase text-[10px] tracking-wider">
                Column Mapping
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Member ID / Code *</label>
                  <select
                    value={idCol}
                    onChange={e => setIdCol(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-white text-xs"
                  >
                    {headers.map((h, i) => (
                      <option key={i} value={i}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Date / Timestamp *</label>
                  <select
                    value={dateCol}
                    onChange={e => setDateCol(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-white text-xs"
                  >
                    {headers.map((h, i) => (
                      <option key={i} value={i}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Time (Optional)</label>
                  <select
                    value={timeCol}
                    onChange={e => setTimeCol(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-white text-xs"
                  >
                    <option value={-1}>Extract from Date Column</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Preview Table */}
              {previewRecords.length > 0 && (
                <div className="pt-2 border-t border-zinc-800">
                  <div className="text-[10px] text-zinc-500 uppercase mb-1.5">Preview (First {previewRecords.length} records)</div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="text-zinc-500 border-b border-zinc-800">
                          <th className="pb-1">Matched ID</th>
                          <th className="pb-1">Date</th>
                          <th className="pb-1">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {previewRecords.map((p, idx) => (
                          <tr key={idx}>
                            <td className="py-1 font-mono text-white">{p.identifier}</td>
                            <td className="py-1 font-mono text-zinc-300">{p.date}</td>
                            <td className="py-1 font-mono text-zinc-300">{p.time}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Notice */}
          {error && (
            <div className="p-3 bg-zinc-950 border border-zinc-700 text-zinc-300 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-zinc-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Import Result Summary */}
          {result && (
            <div className="p-4 bg-zinc-950 border border-zinc-700 rounded-xl space-y-2">
              <div className="flex items-center gap-2 font-semibold text-white text-sm">
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Import Completed</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-2 bg-zinc-900 rounded border border-zinc-800">
                  <div className="text-base font-bold text-white">{result.importedCount}</div>
                  <div className="text-[10px] text-zinc-400">Imported</div>
                </div>
                <div className="p-2 bg-zinc-900 rounded border border-zinc-800">
                  <div className="text-base font-bold text-zinc-300">{result.skippedDuplicates}</div>
                  <div className="text-[10px] text-zinc-400">Duplicates Skipped</div>
                </div>
                <div className="p-2 bg-zinc-900 rounded border border-zinc-800">
                  <div className="text-base font-bold text-zinc-400">{result.unmatchedCount}</div>
                  <div className="text-[10px] text-zinc-400">Unmatched IDs</div>
                </div>
              </div>
              {result.unmatchedIdentifiers?.length > 0 && (
                <div className="text-[11px] text-zinc-400 pt-1">
                  Unmatched IDs (not found in Members): <span className="font-mono text-zinc-300">{result.unmatchedIdentifiers.join(', ')}</span>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-3.5 bg-zinc-950 border-t border-zinc-800 pb-safe flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded text-xs text-zinc-400 hover:text-white"
          >
            {result ? 'Done' : 'Cancel'}
          </button>
          {!result && (
            <button
              type="button"
              onClick={handleImport}
              disabled={importing || validTotal === 0}
              className="flex items-center gap-1.5 bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{importing ? 'Importing...' : `Import ${validTotal} Records`}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
