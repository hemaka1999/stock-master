import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Bill, BillItem } from "./types";

interface StockProduct {
  id: string;
  product_name: string;
  unit_weight: string;
  unit_price: number;
  stock_quantity: number;
}

export const generateStockReport = (products: StockProduct[], totalValue: number) => {
  const doc = new jsPDF();
  const dateStr = new Date().toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  // Header
  doc.setFontSize(22);
  doc.setTextColor(40, 44, 52);
  doc.text("Stock Listing Report", 14, 22);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on: ${dateStr}`, 14, 30);
  
  // Summary Stats at Top
  doc.setFontSize(12);
  doc.setTextColor(40, 44, 52);
  doc.text(`Total Products: ${products.length}`, 14, 40);
  doc.text(`Total Stock Value: Rs.${totalValue.toFixed(2)}`, 14, 46);
  
  // Table
  const tableData = products.map((p) => [
    p.product_name,
    p.unit_weight,
    `Rs.${Number(p.unit_price).toFixed(2)}`,
    p.stock_quantity.toString(),
    `Rs.${(p.unit_price * p.stock_quantity).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: 55,
    head: [["Product Name", "Weight", "Unit Price", "Quantity", "Total Amount"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 4 },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    didDrawPage: (data) => {
      // Footer: Page Number
      const pageSize = doc.internal.pageSize;
      const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(150);
      const str = `Page ${data.pageNumber}`;
      doc.text(str, data.settings.margin.left, pageHeight - 10);
    }
  });

  // Save the PDF
  const filename = `stock-report-${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
};

export const generateBillPDF = (bill: Bill) => {
  const doc = new jsPDF();
  const items = (typeof bill.products === 'string' 
    ? JSON.parse(bill.products) 
    : bill.products) as BillItem[];

  // Shop Header
  doc.setFontSize(24);
  doc.setTextColor(40, 44, 52);
  doc.text("INVOICE", 14, 25);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Bill Number: ${bill.bill_number}`, 14, 32);
  doc.text(`Date: ${new Date(bill.bill_date).toLocaleDateString()}`, 14, 37);

  // Shop Name
  doc.setFontSize(12);
  doc.setTextColor(40, 44, 52);
  doc.setFont("helvetica", "bold");
  doc.text("Shop Name:", 14, 50);
  doc.setFont("helvetica", "normal");
  doc.text(bill.shop_name, 14, 56);

  // Payment Info
  doc.setFont("helvetica", "bold");
  doc.text("Payment Mode:", 140, 50);
  doc.setFont("helvetica", "normal");
  doc.text(bill.payment_method.toUpperCase(), 140, 56);
  if (bill.cheque_number) {
    doc.text(`Cheque #: ${bill.cheque_number}`, 140, 62);
  }

  // Table
  const tableData = items.map((item) => [
    item.name,
    item.unit_weight,
    `Rs.${Number(item.price).toFixed(2)}`,
    item.quantity.toString(),
    `Rs.${Number(item.total).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: 70,
    head: [["Product", "Weight", "Unit Price", "Qty", "Total"]],
    body: tableData,
    theme: "grid",
    headStyles: { fillColor: [40, 44, 52], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 10, cellPadding: 5 },
  });

  // Grand Total
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`Grand Total: Rs.${Number(bill.total_amount).toFixed(2)}`, 140, finalY);

  // Footer / Status
  doc.setFontSize(10);
  doc.setFont("helvetica", "italic");
  doc.text(`Status: ${bill.status.toUpperCase()}`, 14, finalY);

  if (bill.note) {
    doc.setFont("helvetica", "normal");
    doc.text("Note:", 14, finalY + 10);
    doc.setFontSize(9);
    doc.text(bill.note, 14, finalY + 15);
  }

  // Save the PDF
  doc.save(`bill-${bill.bill_number}.pdf`);
};
