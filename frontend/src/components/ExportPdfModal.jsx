import { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getTransactions } from '../api/transactions';

function formatCurrency(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(n));
}

export default function ExportPdfModal({ onClose }) {
  const [rangeType, setRangeType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleExport = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { size: 1000 };

      if (rangeType === 'current_month') {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
        params.startDate = `${y}-${m}-01`;
        params.endDate = `${y}-${m}-${lastDay}`;
      } else if (rangeType === 'custom') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }

      const { data } = await getTransactions(params);
      const transactions = data.content || [];

      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.setTextColor(55, 48, 163); // indigo-800
      doc.text('Transaction Report', 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100);
      let rangeLabel = 'All Transactions';
      if (rangeType === 'current_month') {
        rangeLabel = `Current Month  (${params.startDate} – ${params.endDate})`;
      } else if (rangeType === 'custom') {
        rangeLabel = `${startDate || '—'} to ${endDate || '—'}`;
      }
      doc.text(rangeLabel, 14, 29);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 14, 35);

      autoTable(doc, {
        startY: 42,
        head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
        body: transactions.map((t) => [
          t.date,
          t.description || '—',
          t.category,
          t.type,
          `${t.type === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount)}`,
        ]),
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 247, 255] },
        columnStyles: { 4: { halign: 'right' } },
        didParseCell(hookData) {
          if (hookData.section === 'body' && hookData.column.index === 4) {
            const val = hookData.cell.raw;
            hookData.cell.styles.textColor = val.startsWith('+') ? [22, 163, 74] : [220, 38, 38];
          }
        },
      });

      const income = transactions
        .filter((t) => t.type === 'INCOME')
        .reduce((s, t) => s + Number(t.amount), 0);
      const expenses = transactions
        .filter((t) => t.type === 'EXPENSE')
        .reduce((s, t) => s + Number(t.amount), 0);

      const finalY = (doc.lastAutoTable?.finalY || 42) + 10;
      doc.setFontSize(10);
      doc.setTextColor(22, 163, 74);
      doc.text(`Total Income:   ${formatCurrency(income)}`, 14, finalY);
      doc.setTextColor(220, 38, 38);
      doc.text(`Total Expenses: ${formatCurrency(expenses)}`, 14, finalY + 7);
      doc.setTextColor(55, 48, 163);
      doc.text(`Net Savings:    ${formatCurrency(income - expenses)}`, 14, finalY + 14);

      const filename = `transactions-${rangeType === 'current_month' ? 'current-month' : rangeType}-${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(filename);
      onClose();
    } catch {
      setError('Failed to export. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Export Transactions as PDF</h2>

        <div className="space-y-3 mb-5">
          {[
            { value: 'all', label: 'All Transactions' },
            { value: 'current_month', label: 'Current Month' },
            { value: 'custom', label: 'Custom Date Range' },
          ].map(({ value, label }) => (
            <label key={value} className="flex items-center gap-3 cursor-pointer">
              <input
                type="radio"
                name="rangeType"
                value={value}
                checked={rangeType === value}
                onChange={() => setRangeType(value)}
                className="accent-indigo-600"
              />
              <span className="text-sm text-gray-700">{label}</span>
            </label>
          ))}
        </div>

        {rangeType === 'custom' && (
          <div className="space-y-3 mb-5">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>
        )}

        {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

        <div className="flex gap-2">
          <button
            onClick={handleExport}
            disabled={loading}
            className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-60 text-sm"
          >
            {loading ? 'Generating…' : 'Download PDF'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
