import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { createTransaction } from '../api/transactions';

const VALID_CATEGORIES = ['INCOME', 'FOOD', 'RENT', 'TRANSPORT', 'ENTERTAINMENT', 'HEALTH', 'OTHER'];
const VALID_TYPES = ['INCOME', 'EXPENSE'];

// Normalise a header string to a known field key
function normaliseHeader(h) {
  const s = String(h).trim().toLowerCase().replace(/[^a-z]/g, '');
  if (s === 'date') return 'date';
  if (s === 'description' || s === 'desc' || s === 'note' || s === 'notes') return 'description';
  if (s === 'category' || s === 'cat') return 'category';
  if (s === 'type') return 'type';
  if (s === 'amount' || s === 'amt') return 'amount';
  return null;
}

// Parse an Excel serial date or a string date → YYYY-MM-DD
function parseDate(val) {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number') {
    const d = XLSX.SSF.parse_date_code(val);
    if (!d) return '';
    const mm = String(d.m).padStart(2, '0');
    const dd = String(d.d).padStart(2, '0');
    return `${d.y}-${mm}-${dd}`;
  }
  const s = String(val).trim();
  // already ISO
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // MM/DD/YYYY or DD/MM/YYYY — try Date parse
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${parsed.getFullYear()}-${mm}-${dd}`;
  }
  return s;
}

function validateRow(row) {
  const errors = [];
  if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) errors.push('Invalid date');
  if (!VALID_TYPES.includes(row.type)) errors.push(`Type must be INCOME or EXPENSE`);
  if (!VALID_CATEGORIES.includes(row.category)) errors.push(`Invalid category`);
  if (!row.amount || isNaN(Number(row.amount)) || Number(row.amount) <= 0) errors.push('Amount must be > 0');
  return errors;
}

function parseFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'binary', cellDates: false });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        if (raw.length < 2) return resolve([]);

        const headers = raw[0].map(normaliseHeader);
        const rows = raw.slice(1).map((r) => {
          const obj = {};
          headers.forEach((key, i) => {
            if (key) obj[key] = r[i];
          });
          return {
            date: parseDate(obj.date),
            description: String(obj.description ?? '').trim(),
            category: String(obj.category ?? '').trim().toUpperCase(),
            type: String(obj.type ?? '').trim().toUpperCase(),
            amount: String(obj.amount ?? '').trim(),
          };
        }).filter((r) => r.date || r.amount); // skip completely blank rows

        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsBinaryString(file);
  });
}

export default function ImportTransactionsModal({ onClose, onImported }) {
  const inputRef = useRef();
  const [rows, setRows] = useState(null);        // parsed rows
  const [fileName, setFileName] = useState('');
  const [parseError, setParseError] = useState('');
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState(null);  // { success, failed }

  const handleFile = async (file) => {
    if (!file) return;
    setParseError('');
    setResults(null);
    setFileName(file.name);
    try {
      const parsed = await parseFile(file);
      setRows(parsed);
    } catch {
      setParseError('Could not parse file. Make sure it is a valid CSV or Excel file.');
      setRows(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  };

  const validRows = rows?.filter((r) => validateRow(r).length === 0) ?? [];
  const invalidCount = (rows?.length ?? 0) - validRows.length;

  const handleImport = async () => {
    setImporting(true);
    let success = 0;
    let failed = 0;
    for (const row of validRows) {
      try {
        await createTransaction({
          date: row.date,
          description: row.description || null,
          category: row.category,
          type: row.type,
          amount: Number(row.amount),
        });
        success++;
      } catch {
        failed++;
      }
    }
    setImporting(false);
    setResults({ success, failed });
    if (success > 0) onImported?.();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">Import Transactions</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">

          {/* Results screen */}
          {results ? (
            <div className="text-center py-6 space-y-3">
              <div className="text-4xl">{results.failed === 0 ? '✅' : '⚠️'}</div>
              <p className="text-gray-800 font-medium">
                {results.success} transaction{results.success !== 1 ? 's' : ''} imported successfully
                {results.failed > 0 && `, ${results.failed} failed`}.
              </p>
              <button
                onClick={onClose}
                className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Expected format hint */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-700 space-y-1">
                <p className="font-semibold">Expected columns (in any order):</p>
                <p><span className="font-medium">date</span> · <span className="font-medium">type</span> (INCOME / EXPENSE) · <span className="font-medium">category</span> (FOOD, RENT, TRANSPORT, ENTERTAINMENT, HEALTH, OTHER, INCOME) · <span className="font-medium">amount</span> · <span className="font-medium">description</span> (optional)</p>
              </div>

              {/* Drop zone */}
              {!rows && (
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => inputRef.current.click()}
                  className="border-2 border-dashed border-indigo-200 rounded-xl p-10 text-center cursor-pointer hover:bg-indigo-50 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mx-auto text-indigo-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm text-gray-600 font-medium">Click to browse or drag & drop</p>
                  <p className="text-xs text-gray-400 mt-1">CSV or Excel (.xlsx, .xls)</p>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files[0])}
                  />
                </div>
              )}

              {parseError && <p className="text-red-600 text-sm">{parseError}</p>}

              {/* Preview */}
              {rows && (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">{fileName}</span> — {rows.length} row{rows.length !== 1 ? 's' : ''} found
                      {invalidCount > 0 && <span className="text-amber-600 ml-2">({invalidCount} with errors — skipped)</span>}
                    </p>
                    <button
                      onClick={() => { setRows(null); setFileName(''); inputRef.current.value = ''; }}
                      className="text-xs text-gray-400 hover:text-gray-600 underline"
                    >
                      Change file
                    </button>
                  </div>

                  <div className="overflow-auto max-h-64 rounded-lg border border-gray-200">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-gray-50">
                        <tr className="border-b border-gray-200 text-left text-gray-500">
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Category</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                          <th className="px-3 py-2">Description</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, i) => {
                          const errs = validateRow(row);
                          const ok = errs.length === 0;
                          return (
                            <tr key={i} className={`border-b border-gray-100 ${ok ? '' : 'bg-red-50'}`}>
                              <td className="px-3 py-1.5 text-gray-400">{i + 1}</td>
                              <td className="px-3 py-1.5">{row.date || <span className="text-red-500">—</span>}</td>
                              <td className="px-3 py-1.5">{row.type || <span className="text-red-500">—</span>}</td>
                              <td className="px-3 py-1.5">{row.category || <span className="text-red-500">—</span>}</td>
                              <td className="px-3 py-1.5 text-right">{row.amount || <span className="text-red-500">—</span>}</td>
                              <td className="px-3 py-1.5 text-gray-500">{row.description || '—'}</td>
                              <td className="px-3 py-1.5">
                                {ok
                                  ? <span className="text-green-600 font-medium">✓</span>
                                  : <span className="text-red-500" title={errs.join(', ')}>⚠ {errs[0]}</span>
                                }
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {rows && !results && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              {validRows.length} valid row{validRows.length !== 1 ? 's' : ''} will be imported
            </p>
            <div className="flex gap-2">
              <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={validRows.length === 0 || importing}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm disabled:opacity-50"
              >
                {importing ? 'Importing…' : `Import ${validRows.length} Transaction${validRows.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
