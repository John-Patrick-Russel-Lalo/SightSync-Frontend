import { createPortal } from "react-dom";
import { Loader2, Printer, X } from "lucide-react";
import { parseWallClock } from "../../utils/dateTime";
import "./PosReceipt.css";

const money = (value) => new Intl.NumberFormat("en-PH", {
  style: "currency", currency: "PHP",
}).format(Number(value) || 0);

export default function PosReceipt({ sale, loading = false, completed = false, onClose }) {
  const date = parseWallClock(sale.created_at);
  return createPortal(
    <div className="pos-receipt-dialog" role="dialog" aria-modal="true" aria-labelledby="pos-receipt-title">
      <div className="pos-receipt-panel">
        <div className="pos-receipt-actions">
          <h2 id="pos-receipt-title">{completed ? "Sale completed — Receipt" : "Sale receipt"}</h2>
          <button type="button" onClick={onClose} aria-label="Close receipt"><X size={20} /></button>
        </div>
        {loading ? <p className="pos-receipt-loading"><Loader2 className="animate-spin" /> Loading receipt...</p> : (
          <>
            <article className="pos-receipt-paper">
              <header>
                <h3>SIGHTSYNC</h3>
                <p>Sales Receipt</p>
                <strong>{sale.receipt_number}</strong>
                <p>{date ? date.toLocaleString("en-PH") : ""}</p>
              </header>
              {sale.status && sale.status !== "completed" && <p className="pos-receipt-status">{sale.status.toUpperCase()}</p>}
              <p>Customer: {sale.customer_name || sale.patient_name || "Walk-in Customer"}</p>
              {sale.sold_by_name && <p>Cashier: {sale.sold_by_name}</p>}
              <p>Payment: {(sale.payment_method || "cash").toUpperCase()}</p>
              <table>
                <thead><tr><th>Item / Unit price</th><th>Qty</th><th>Amount</th></tr></thead>
                <tbody>
                  {(sale.items || []).map((line, index) => (
                    <tr key={line.id ?? index}>
                      <td><strong>{line.product_name ?? line.productName ?? line.sku}</strong><small>{line.sku}</small><small>{money(line.unit_price ?? line.unitPrice)}</small></td>
                      <td>{line.quantity}</td>
                      <td>{money(line.line_total ?? line.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl>
                <div><dt>Subtotal</dt><dd>{money(sale.subtotal)}</dd></div>
                <div><dt>Discount</dt><dd>- {money(sale.discount_amount)}</dd></div>
                <div><dt>Tax</dt><dd>{money(sale.tax_amount)}</dd></div>
                <div className="pos-receipt-total"><dt>Total</dt><dd>{money(sale.total)}</dd></div>
                {sale.amount_tendered != null && <div><dt>Amount tendered</dt><dd>{money(sale.amount_tendered)}</dd></div>}
                {sale.change_amount != null && <div><dt>Change</dt><dd>{money(sale.change_amount)}</dd></div>}
              </dl>
              <footer>Thank you for your purchase!</footer>
            </article>
            <div className="pos-receipt-actions pos-receipt-buttons">
              <button type="button" onClick={() => window.print()}><Printer size={18} /> Print receipt</button>
              <button type="button" onClick={onClose}>{completed ? "New Sale" : "Close"}</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
