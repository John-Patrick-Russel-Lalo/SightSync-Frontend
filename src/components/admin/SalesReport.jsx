import { useMemo, useState } from "react";
import Pagination from "../Pagination";
import { usePagination } from "../../utils/usePagination";
import { parseWallClock } from "../../utils/dateTime";
import PosReceipt from "./PosReceipt";

const money = (value) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(Number(value) || 0);
const dateLabel = (value) => parseWallClock(value)?.toLocaleString("en-PH") || "—";
const completed = (sale) => (sale.status || "completed").toLowerCase() === "completed";

export default function SalesReport({ sales, startDate, endDate, loading, error, fetchSale }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [receipt, setReceipt] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const rows = useMemo(() => sales.filter((sale) => {
    const matchesStatus = status === "all" || (sale.status || "completed").toLowerCase() === status;
    const text = [sale.receipt_number, sale.customer_name, sale.patient_name, sale.sold_by_name].join(" ").toLowerCase();
    return matchesStatus && text.includes(search.trim().toLowerCase());
  }), [sales, search, status]);
  const pagination = usePagination(rows, 10);
  const paid = rows.filter(completed);
  const sum = (key) => paid.reduce((total, sale) => total + Number(sale[key] || 0), 0);

  const exportCsv = () => {
    const data = [
      ["Receipt", "Date", "Customer", "Cashier", "Payment", "Status", "Subtotal", "Discount", "Tax", "Total"],
      ...rows.map((s) => [s.receipt_number, dateLabel(s.created_at), s.customer_name || s.patient_name || "Walk-in Customer", s.sold_by_name || "", s.payment_method, s.status || "completed", s.subtotal, s.discount_amount, s.tax_amount, s.total]),
    ];
    const csv = data.map((row) => row.map((value) => {
      const text = String(value ?? "");
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sales-report-${startDate}-${endDate}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const viewReceipt = async (sale) => {
    setReceiptLoading(true);
    setReceiptError("");
    try { setReceipt(await fetchSale(sale.id)); }
    catch (err) { setReceiptError(err.message || "Unable to load receipt."); }
    finally { setReceiptLoading(false); }
  };

  return (
    <section className="bg-[#F8F3EC] border border-[#DCD0C0] rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold text-stone-900">Sales Report</h2><p className="text-sm text-stone-600">{startDate} to {endDate} · Uses the selected Analytics period.</p></div>
        <button type="button" onClick={exportCsv} disabled={loading || Boolean(error) || !rows.length} className="rounded-xl bg-[#8B1E42] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Export CSV</button>
      </div>
      {loading ? <p role="status">Loading sales report...</p> : error ? <p role="alert" className="text-rose-700">Unable to load sales report: {error}. Use Refresh to retry.</p> : <>
        <div className="flex flex-wrap gap-3">
          <input aria-label="Search sales report" placeholder="Search receipt, customer, cashier..." value={search} onChange={(e) => { setSearch(e.target.value); pagination.reset(); }} className="rounded-xl border border-[#DCD0C0] bg-white px-3 py-2 text-sm flex-1" />
          <select aria-label="Sales report status" value={status} onChange={(e) => { setStatus(e.target.value); pagination.reset(); }} className="rounded-xl border border-[#DCD0C0] bg-white px-3 py-2 text-sm">
            <option value="all">All statuses</option><option value="completed">Completed</option><option value="voided">Voided</option><option value="refunded">Refunded</option><option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
          {[["Completed sales", paid.length], ["Sales total", money(sum("total"))], ["Subtotal", money(sum("subtotal"))], ["Discounts", money(sum("discount_amount"))], ["Tax", money(sum("tax_amount"))]].map(([label, value]) => <div key={label} className="rounded-xl bg-[#F2EAE1] p-3"><p>{label}</p><strong>{value}</strong></div>)}
        </div>
        <p className="text-xs text-stone-500">Totals reflect the search and status filters. Only completed sales contribute to totals; voided, refunded, and cancelled sales are excluded.</p>
        {receiptError && <p role="alert" className="text-rose-700">{receiptError}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead><tr>{["Receipt / Date", "Customer", "Cashier", "Payment", "Status", "Total", "Receipt"].map((label) => <th key={label} className="p-3 border-b border-[#DCD0C0]">{label}</th>)}</tr></thead>
            <tbody>{pagination.pageItems.map((sale) => <tr key={sale.id} className="border-b border-[#E3D8CC]">
              <td className="p-3"><strong>{sale.receipt_number}</strong><div className="text-xs text-stone-500">{dateLabel(sale.created_at)}</div></td>
              <td className="p-3">{sale.customer_name || sale.patient_name || "Walk-in Customer"}</td><td className="p-3">{sale.sold_by_name || "—"}</td>
              <td className="p-3 uppercase">{sale.payment_method || "cash"}</td><td className="p-3 capitalize">{sale.status || "completed"}</td><td className="p-3 whitespace-nowrap">{money(sale.total)}</td>
              <td className="p-3"><button type="button" disabled={receiptLoading} onClick={() => viewReceipt(sale)} className="font-semibold text-[#8B1E42] disabled:opacity-50">View receipt</button></td>
            </tr>)}</tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-stone-500">No sales found for this period and filters.</p>}
        </div>
        {receiptLoading && <p role="status">Loading receipt...</p>}
        <Pagination {...pagination} onPageChange={pagination.setPage} itemLabel="sales" />
      </>}
      {receipt && <PosReceipt sale={receipt} onClose={() => setReceipt(null)} />}
    </section>
  );
}
