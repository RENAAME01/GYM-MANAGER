import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Export clean UTF-8 CSV with Excel BOM
export function downloadCSV(filename, headers, rows) {
  const csvContent = [
    headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','),
    ...rows.map(row => 
      row.map(cell => `"${(cell !== null && cell !== undefined ? String(cell) : '').replace(/"/g, '""')}"`).join(',')
    )
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Helper to make text PDF-safe (replace unsupported Unicode symbols like ₹ in Helvetica)
function pdfSafe(val) {
  return String(val ?? '').replace(/₹/g, 'Rs. ');
}

// Export clean professional monochrome PDF using jsPDF + autoTable
export function downloadPDF({ title, subtitle, filename, headers, data, settings, summary }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  });

  const gymName = pdfSafe((settings?.gym_name || 'GYM MANAGEMENT').toUpperCase());
  const address = pdfSafe(settings?.gym_address || '');
  const phone = settings?.gym_phone ? `Phone: ${pdfSafe(settings.gym_phone)}` : '';

  // Header - Clean Monochrome
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text(gymName, 40, 45);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  const subInfo = [address, phone].filter(Boolean).join(' | ');
  if (subInfo) {
    doc.text(subInfo, 40, 60);
  }

  // Divider line
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.75);
  doc.line(40, 70, 555, 70);

  // Report Title & Date Range
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 30, 30);
  doc.text(pdfSafe(title), 40, 92);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`, 555, 92, { align: 'right' });

  if (subtitle) {
    doc.text(pdfSafe(subtitle), 40, 106);
  }

  // Optional Summary Box
  let startY = subtitle ? 118 : 106;
  if (summary && summary.length > 0) {
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(40, startY, 515, 24, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    
    const summaryText = summary.map(pdfSafe).join('   |   ');
    doc.text(summaryText, 50, startY + 16);
    startY += 34;
  } else {
    startY += 10;
  }

  const safeHeaders = headers.map(pdfSafe);
  const safeBody = data.map(row => row.map(pdfSafe));

  // Generate Table
  autoTable(doc, {
    startY: startY,
    head: [safeHeaders],
    body: safeBody,
    margin: { left: 40, right: 40 },
    theme: 'plain',
    headStyles: {
      fillColor: [230, 230, 230],
      textColor: [20, 20, 20],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 5
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [40, 40, 40],
      cellPadding: 4.5
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250]
    },
    tableLineColor: [220, 220, 220],
    tableLineWidth: 0.5,
    didDrawPage: function (data) {
      // Footer page numbering
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(140, 140, 140);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount} - Confidential Gym Record`,
        40,
        doc.internal.pageSize.height - 25
      );
    }
  });

  doc.save(`${filename}.pdf`);
}
