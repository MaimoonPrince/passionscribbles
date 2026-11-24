import { Scissors } from 'lucide-react'

import './invoice-sheet.css'

import type { InvoiceWords } from '@/content/copy/invoice'
import { formatInvoiceAmount as money, formatLabelPhone } from '@/lib/invoice/format'
import { labelSize } from '@/lib/invoice/label-fit'
import type { Invoice } from '@/lib/invoice/model'
import type { InvoiceSeller } from '@/lib/invoice/seller'

// Cash on delivery is off (D-016). The "Cash to collect" line exists in the template (docs/05 8.4)
// and appears only if this is ever switched on.
const CASH_ON_DELIVERY = false

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')

// "Chennai, Tamil Nadu 600037", leaving out whatever is empty.
const place = (s: InvoiceSeller) => [[s.city, s.state].filter(Boolean).join(', '), s.pin].filter(Boolean).join(' ')
const sellerLines = (s: InvoiceSeller) => [s.addressLine1, s.addressLine2, place(s)].filter((l): l is string => Boolean(l))

// The A4 sheet (docs/05 8.4; mockup docs/mockups/invoice-v1.html). The labels below the cut line
// come only on the staff copy of an order with a hard copy (toInvoice decides).
export function InvoiceSheet({ invoice: inv, words: w }: { invoice: Invoice; words: InvoiceWords }) {
  return (
    <article className="invoice-page" aria-label={`${w.title} ${inv.number}`}>
      <div className="invoice-zone">
        <header className="invoice-head">
          <div>
            <div className="invoice-wordmark">{w.wordmark}</div>
            <div className="invoice-seller">
              {[inv.seller.name, ...sellerLines(inv.seller), inv.seller.email].filter(Boolean).map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
          <div className="invoice-title">
            <h1>{w.title}</h1>
            <dl>
              <dt>{w.number}</dt>
              <dd>{inv.number}</dd>
              <dt>{w.date}</dt>
              <dd>{inv.date}</dd>
              <dt>{w.order}</dt>
              <dd>{inv.orderCode}</dd>
            </dl>
          </div>
        </header>

        <div className="invoice-billto">
          <b className="invoice-cap">{w.billTo}</b>
          {[inv.billTo.name, ...inv.billTo.lines].join(' · ')}
        </div>

        <table className="invoice-table">
          <thead>
            <tr>
              <th>{w.columns.item}</th>
              <th>{w.columns.format}</th>
              <th className="num">{w.columns.qty}</th>
              <th className="num">{w.columns.rate}</th>
              <th className="num">{w.columns.amount}</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((i, n) => (
              <tr key={n}>
                <td>{i.title}</td>
                <td>{[w.formats[i.format], i.style ? w.styles[i.style] : null].filter(Boolean).join(' · ')}</td>
                <td className="num">{i.quantity}</td>
                <td className="num">{money(i.unitPaise)}</td>
                <td className="num">{money(i.linePaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-totals">
          <div><span>{w.subtotal}</span><span>{money(inv.subtotalPaise)}</span></div>
          <div><span>{w.shipping}</span><span>{money(inv.shippingPaise)}</span></div>
          <div className="grand"><span>{w.total}</span><span>{money(inv.totalPaise)}</span></div>
        </div>
        <div className="invoice-words">{inv.totalInWords}</div>

        <dl className="invoice-pay">
          <dt>{w.payment}</dt>
          <dd>{w.methods[inv.payment.method]}</dd>
          {inv.payment.reference && (
            <>
              <dt>{w.reference}</dt>
              <dd>{inv.payment.reference}</dd>
            </>
          )}
        </dl>

        <div className="invoice-thanks">
          <strong>{w.thanks}</strong>
          <span>{w.gst}</span>
        </div>
      </div>

      {inv.labels && (
        <>
          <div className="invoice-cut" aria-hidden="true">
            <span><Scissors aria-hidden="true" />{w.cut}</span>
          </div>
          <div className="invoice-labels">
            <div className="invoice-box invoice-from">
              <div className="invoice-cap">{w.from}</div>
              <p>
                {[inv.labels.from.name, ...sellerLines(inv.labels.from), formatLabelPhone(inv.labels.from.phone)].filter(Boolean).map((line) => (
                  <span key={line}>{line}<br /></span>
                ))}
              </p>
            </div>
            <div className="invoice-box invoice-to" data-testid="label-to" data-size={labelSize(inv.labels.to)}>
              <div className="invoice-cap">{w.to}</div>
              <div className="name">{inv.labels.to.name}</div>
              <div className="addr">
                {inv.labels.to.lines.map((line) => (
                  <span key={line}>{line}<br /></span>
                ))}
              </div>
              <div className="pin">{inv.labels.to.pin}</div>
              <div className="phone">{formatLabelPhone(inv.labels.to.phone)}</div>
              {CASH_ON_DELIVERY && <div>{fill(w.cashToCollect, { amount: money(inv.totalPaise) })}</div>}
              <div className="foot">
                <span>{fill(w.orderCode, { code: inv.labels.orderCode })}</span>
                <span className="invoice-tag">{w.prepaid}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </article>
  )
}
