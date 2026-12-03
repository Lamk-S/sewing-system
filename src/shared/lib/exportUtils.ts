export type ColumnFormat = 'text' | 'number' | 'currency';

export interface ExportColumn<T> {
  header: string;
  dataKey: keyof T & string;
  format?: ColumnFormat;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(value);
}

function formatDateTime(): string {
  return new Date().toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'long',
    timeStyle: 'short',
  });
}

export const exportToExcel = async <T extends object>(data: T[], filename: string) => {
  if (data.length === 0) return;

  const ExcelJS = (await import('exceljs')).default;
  const { saveAs } = await import('file-saver');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'LamkSew';
  workbook.created = new Date();
  
  const worksheet = workbook.addWorksheet('Reporte', {
    properties: { tabColor: { argb: 'FF1E3A5F' } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const records = data as Record<string, unknown>[];
  const headers = Object.keys(records[0] ?? {});
  
  worksheet.columns = headers.map(header => ({
    header: header.replace(/_/g, ' ').toUpperCase(),
    key: header,
    width: 22,
  }));

  records.forEach(row => {
    worksheet.addRow(row);
  });

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.height = 24;
  headerRow.eachCell(cell => {
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    };
  });

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `${filename}.xlsx`);
};

export const exportToPDF = async <T extends object>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
  title: string
) => {
  if (data.length === 0) return;

  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF();
  const records = data as Record<string, unknown>[];

  // Header branding
  doc.setFillColor(30, 58, 95);
  doc.rect(0, 0, 210, 18, 'F');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('LamkSew', 14, 11);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistema de Producción y Destajo', 40, 11);

  // Título
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 28);

  // Fecha generación
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generado: ${formatDateTime()} (America/Lima)`, 14, 33);
  doc.text(`Total registros: ${data.length} • Cálculo con tarifa congelada al registrar`, 14, 37);

  const tableData = records.map(row =>
    columns.map(col => {
      const val = row[col.dataKey as string];
      if (col.format === 'currency' && typeof val === 'number') {
        return formatCurrency(val);
      }
      if (col.format === 'number' && typeof val === 'number') {
        return val.toLocaleString('es-PE');
      }
      return (val ?? '-') as string | number;
    })
  );

  const headers = columns.map(col => col.header);

  autoTable(doc, {
    startY: 42,
    head: [headers],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 95],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'center',
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
    },
    didDrawPage: (hookData) => {
      const pageCount = doc.getNumberOfPages();
      const currentPage = hookData.pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `© 2026 LamkSew • Página ${currentPage} de ${pageCount}`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  doc.save(`${filename}.pdf`);
};
