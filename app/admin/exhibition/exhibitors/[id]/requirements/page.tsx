"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Loader2,
  Printer,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchExhibitorRequirements,
  type ExtraRequirementRequest,
} from "@/lib/api/extraRequirements";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatPdfCurrency = (amount: number) =>
  `INR ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)}`;

function isRequestPaid(request: ExtraRequirementRequest) {
  return String(request.payment?.status || "").toLowerCase() === "paid";
}

export default function ExhibitorExtraRequirementsPage() {
  const params = useParams();
  const router = useRouter();
  const exhibitorId = params.id as string;
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "pending">("all");
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchExhibitorRequirements>> | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const result = await fetchExhibitorRequirements(exhibitorId);
        setData(result);
      } catch (error: any) {
        if (error.message === "unauthorized") {
          router.push("/admin/login");
          return;
        }
        toast.error(error.message || "Failed to load exhibitor requirements");
      } finally {
        setLoading(false);
      }
    };

    if (exhibitorId) load();
  }, [exhibitorId, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600">Loading extra requirements...</span>
      </div>
    );
  }

  if (!data) return null;

  const filteredRequests = data.requests.filter((request) => {
    if (paymentFilter === "paid") return isRequestPaid(request);
    if (paymentFilter === "pending") return !isRequestPaid(request);
    return true;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      const contentWidth = pageWidth - margin * 2; // 182mm on A4
      const bottomLimit = pageHeight - 18;
      const lineH = 4.8;
      let y = 16;

      // Explicit non-overlapping column positions (sum fits cleanly in 182mm)
      const colServiceX = margin + 2;
      const colServiceW = 28;
      const colDescX = margin + 34;
      const colDescW = 70;
      const colQtyRightX = margin + 134;
      const colAmountRightX = pageWidth - margin - 2;

      const ensureSpace = (needed: number) => {
        if (y + needed > bottomLimit) {
          doc.addPage();
          y = 16;
        }
      };

      const drawWrappedText = (
        lines: string[],
        x: number,
        startY: number,
        opts?: { align?: "left" | "right" },
      ) => {
        lines.forEach((line, i) => {
          if (opts?.align === "right") {
            doc.text(line, x, startY + i * lineH, { align: "right" });
          } else {
            doc.text(line, x, startY + i * lineH);
          }
        });
      };

      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(17);
      doc.setTextColor(17, 24, 39);
      const titleLines = doc.splitTextToSize(data.exhibitor.company || "Exhibitor", contentWidth);
      drawWrappedText(titleLines, margin, y);
      y += titleLines.length * 6.5 + 1;

      // Exhibitor meta
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(75, 85, 99);
      const metaParts = [
        data.exhibitor.name,
        data.exhibitor.email,
        data.exhibitor.phone,
        data.exhibitor.booth ? `Booth ${data.exhibitor.booth}` : "",
      ].filter(Boolean);
      const metaLines = doc.splitTextToSize(metaParts.join("  |  "), contentWidth);
      drawWrappedText(metaLines, margin, y);
      y += metaLines.length * lineH + 1.5;

      doc.setFontSize(8.5);
      doc.setTextColor(107, 114, 128);
      doc.text(
        `Extra Requirements Report  |  Filter: ${paymentFilter.toUpperCase()}  |  Generated: ${new Date().toLocaleString("en-IN")}`,
        margin,
        y,
      );
      y += 4.5;

      doc.setDrawColor(209, 213, 219);
      doc.setLineWidth(0.3);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;

      // Summary cards (4 equal boxes)
      const summaryItems = [
        { label: "Requests", value: String(data.summary.requestCount) },
        { label: "Items", value: String(data.summary.itemCount) },
        { label: "Paid", value: formatPdfCurrency(data.summary.paidAmount) },
        { label: "Pending", value: formatPdfCurrency(data.summary.pendingAmount) },
      ];
      const gap = 3;
      const boxW = (contentWidth - gap * 3) / 4;
      const boxH = 16;
      summaryItems.forEach((s, i) => {
        const bx = margin + i * (boxW + gap);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(bx, y, boxW, boxH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(s.label, bx + 3, y + 5.5);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(17, 24, 39);
        const valLines = doc.splitTextToSize(s.value, boxW - 6);
        doc.text(valLines[0] || s.value, bx + 3, y + 12);
      });
      y += boxH + 8;

      const drawTableHeader = () => {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 7.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text("SERVICE", colServiceX, y + 5);
        doc.text("DESCRIPTION", colDescX, y + 5);
        doc.text("QTY", colQtyRightX, y + 5, { align: "right" });
        doc.text("AMOUNT", colAmountRightX, y + 5, { align: "right" });
        y += 7.5;
        doc.setDrawColor(203, 213, 225);
        doc.line(margin, y, pageWidth - margin, y);
        y += 5;
      };

      // Requests
      if (filteredRequests.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(107, 114, 128);
        doc.text("No extra requirements found for the selected filter.", margin, y);
      } else {
        filteredRequests.forEach((req, idx) => {
          ensureSpace(40);
          const paid = isRequestPaid(req);
          const submitted = req.submittedAt
            ? new Date(req.submittedAt).toLocaleString("en-IN")
            : "-";

          // Request header bar
          doc.setFillColor(239, 246, 255);
          doc.setDrawColor(191, 219, 254);
          doc.rect(margin, y, contentWidth, 10, "FD");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(30, 58, 138);
          doc.text(`Request #${filteredRequests.length - idx}`, margin + 3, y + 6.5);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(51, 65, 85);
          doc.text(
            `${submitted}  |  ${paid ? "PAID" : "PENDING"}`,
            pageWidth - margin - 3,
            y + 6.5,
            { align: "right" },
          );
          y += 12;

          drawTableHeader();

          const items = req.items || [];
          if (items.length === 0) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(107, 114, 128);
            doc.text("No line items stored for this request.", colServiceX, y);
            y += 7;
          } else {
            for (const item of items) {
              doc.setFont("helvetica", "bold");
              doc.setFontSize(8.5);
              const typeLines = doc.splitTextToSize(item.type || "-", colServiceW);

              doc.setFont("helvetica", "normal");
              doc.setFontSize(8.5);
              const descText = [item.description || "-", item.specifications || ""]
                .filter(Boolean)
                .join(" - ");
              const descLines = doc.splitTextToSize(descText, colDescW);

              const lineCount = Math.max(typeLines.length, descLines.length, 1);
              const rowH = lineCount * lineH + 3.5;

              if (y + rowH > bottomLimit) {
                doc.addPage();
                y = 16;
                drawTableHeader();
              }

              doc.setFont("helvetica", "bold");
              doc.setFontSize(8.5);
              doc.setTextColor(17, 24, 39);
              drawWrappedText(typeLines, colServiceX, y);

              doc.setFont("helvetica", "normal");
              doc.setFontSize(8.5);
              doc.setTextColor(55, 65, 81);
              drawWrappedText(descLines, colDescX, y);

              doc.text(String(item.quantity ?? 0), colQtyRightX, y, { align: "right" });
              doc.setFont("helvetica", "bold");
              doc.setTextColor(17, 24, 39);
              doc.text(formatPdfCurrency(item.totalPrice || 0), colAmountRightX, y, {
                align: "right",
              });

              y += rowH - 1;
              doc.setDrawColor(241, 245, 249);
              doc.line(margin, y, pageWidth - margin, y);
              y += 4;
            }
          }

          // Footer block: Payment info (left) & Totals (right) — strictly separate columns
          const paymentText = req.payment
            ? [
                `Invoice: ${req.payment.invoiceNumber}`,
                `Method: ${req.payment.paymentMethod || "-"}`,
                `Status: ${paid ? "Paid" : req.payment.status}`,
              ]
            : ["No invoice generated yet."];
          const paymentLines = paymentText.flatMap((line) => doc.splitTextToSize(line, 98));
          const blockH = Math.max(paymentLines.length * lineH + 4, 24);
          ensureSpace(blockH + 8);

          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(226, 232, 240);
          doc.rect(margin, y, contentWidth, blockH, "FD");

          const blockTextY = y + 5.5;
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text("PAYMENT DETAILS", margin + 3, blockTextY);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(51, 65, 85);
          drawWrappedText(paymentLines, margin + 3, blockTextY + 4.8);

          const totalLabelX = pageWidth - margin - 52;
          const totalValX = pageWidth - margin - 3;
          let ty = blockTextY;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          doc.text("Services:", totalLabelX, ty);
          doc.text(formatPdfCurrency(req.totals.servicesTotal), totalValX, ty, { align: "right" });
          ty += 4.6;
          doc.text("GST:", totalLabelX, ty);
          doc.text(formatPdfCurrency(req.totals.gst), totalValX, ty, { align: "right" });
          ty += 4.6;
          doc.text("Deposit:", totalLabelX, ty);
          doc.text(formatPdfCurrency(req.totals.deposit), totalValX, ty, { align: "right" });
          ty += 5.4;
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(17, 24, 39);
          doc.text("Grand Total:", totalLabelX, ty);
          doc.text(formatPdfCurrency(req.totals.total), totalValX, ty, { align: "right" });

          y += blockH + 10;
        });
      }

      // Page numbers
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p += 1) {
        doc.setPage(p);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${p} of ${totalPages}`, pageWidth / 2, pageHeight - 8, {
          align: "center",
        });
      }

      const safeCompany = (data.exhibitor.company || "exhibitor")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      doc.save(`${safeCompany}-extra-requirements.pdf`);
      toast.success("PDF downloaded");
    } catch (error: any) {
      toast.error(error?.message || "Failed to generate PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <button
        onClick={() => router.push("/admin/exhibition/requirements")}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 print:hidden"
      >
        <ArrowLeft className="h-5 w-5" />
        Back to all exhibitors
      </button>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{data.exhibitor.company || "Exhibitor"}</h1>
          <p className="text-gray-600 mt-1">
            {data.exhibitor.name} · {data.exhibitor.email}
            {data.exhibitor.booth ? ` · Booth ${data.exhibitor.booth}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {downloadingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadingPdf ? "Generating PDF..." : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <Link
            href={`/admin/exhibition/exhibitors/${exhibitorId}`}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100"
          >
            View exhibitor profile
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <p className="text-sm text-gray-600">Filter extra requirements by payment status</p>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as "all" | "paid" | "pending")}
          className="w-full sm:w-56 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <SummaryCard label="Requests" value={String(data.summary.requestCount)} />
        <SummaryCard label="Items requested" value={String(data.summary.itemCount)} />
        <SummaryCard label="Paid" value={formatCurrency(data.summary.paidAmount)} />
        <SummaryCard label="Pending payment" value={formatCurrency(data.summary.pendingAmount)} />
      </div>

      {data.requests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-700 font-medium">No extra requirements submitted</p>
          <p className="text-sm text-gray-500 mt-1">This exhibitor has not applied for extra services yet.</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-700 font-medium">No {paymentFilter} requirements</p>
          <p className="text-sm text-gray-500 mt-1">Try another payment status in the dropdown.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredRequests.map((request, index) => (
            <RequestCard key={request.id} request={request} index={filteredRequests.length - index} />
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function RequestCard({ request, index }: { request: ExtraRequirementRequest; index: number }) {
  const paid = isRequestPaid(request);

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-900">Request #{index}</p>
          <p className="text-sm text-gray-500">
            Submitted{" "}
            {request.submittedAt
              ? new Date(request.submittedAt).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
            {request.status || "pending"}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
              paid ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
            }`}
          >
            {paid ? <CheckCircle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {paid ? "Payment received" : "Payment pending"}
          </span>
        </div>
      </div>

      <div className="px-6 py-4 overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="text-left text-xs uppercase text-gray-500">
              <th className="pb-2">Service</th>
              <th className="pb-2">Description</th>
              <th className="pb-2">Qty</th>
              <th className="pb-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(request.items || []).length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-sm text-gray-500">
                  No line items were stored for this request.
                </td>
              </tr>
            ) : (
              request.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 text-sm font-medium text-gray-900">{item.type}</td>
                  <td className="py-3 text-sm text-gray-600">
                    <div>{item.description}</div>
                    {item.specifications ? (
                      <div className="text-xs text-gray-400 mt-0.5">{item.specifications}</div>
                    ) : null}
                  </td>
                  <td className="py-3 text-sm text-gray-700">{item.quantity}</td>
                  <td className="py-3 text-sm text-right font-medium text-gray-900">
                    {formatCurrency(item.totalPrice || 0)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">Request total</p>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Services</span>
              <span>{formatCurrency(request.totals.servicesTotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>GST</span>
              <span>{formatCurrency(request.totals.gst)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Deposit</span>
              <span>{formatCurrency(request.totals.deposit)}</span>
            </div>
            <div className="flex justify-between font-semibold text-gray-900 pt-1">
              <span>Grand total</span>
              <span>{formatCurrency(request.totals.total)}</span>
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">Payment</p>
          {request.payment ? (
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Invoice</span>
                <span className="font-medium text-gray-900">{request.payment.invoiceNumber}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Amount</span>
                <span>{formatCurrency(request.payment.amount)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Method</span>
                <span>{request.payment.paymentMethod || "—"}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Status</span>
                <span className={paid ? "text-green-700 font-medium" : "text-yellow-700 font-medium"}>
                  {paid ? "Paid" : request.payment.status}
                </span>
              </div>
              {request.payment.invoiceId ? (
                <Link
                  href={`/admin/financial/invoices/${request.payment.invoiceId}`}
                  className="inline-flex items-center gap-1 mt-2 text-blue-700 hover:text-blue-900"
                >
                  <FileText className="h-4 w-4" />
                  Open invoice
                </Link>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No invoice has been generated for this request yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
