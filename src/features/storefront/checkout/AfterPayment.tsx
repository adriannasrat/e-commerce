import { useEffect, useState } from "react";
import { formatPrice } from "../products";
import { paths } from "../routes";
import { Spinner } from "../ui/Loading";
import OrderLines from "./OrderLines";
import { type Order, arrival, deliveries, deliveryPrice, orderNumber } from "./orderDetails";

// The API normally has Stripe's answer within a second or two. Past this,
// something is wrong at Stripe or on the network, and the page says so.
const LATE_AFTER_MS = 5000;

// Both views open with the same ring in the same place. It turns around the
// level meter while the purchase is processed, then closes around a tick.
function Ring({ confirmed = false }: { confirmed?: boolean }) {
  return (
    <div className="cp-ring" data-confirmed={confirmed} aria-hidden="true">
      <svg viewBox="0 0 96 96">
        <circle className="cp-ring-track" cx="48" cy="48" r="46" />
        <circle className="cp-ring-line" cx="48" cy="48" r="46" pathLength="1" />
        {confirmed && <path d="M33 49.5 43.5 60 64 37.5" pathLength="1" />}
      </svg>
      {!confirmed && <Spinner large />}
    </div>
  );
}

// Shown to a visitor back from Stripe until the API knows the payment is in.
export function ProcessingPurchase() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), LATE_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="cp-after cp-after--processing">
      <Ring />
      <h1 id="order-title" tabIndex={-1}>
        Processing your purchase.
      </h1>
      <p className="cp-after-lead" role="status">
        {late
          ? "This is taking longer than usual. Your order is saved, so please do not pay again."
          : "Just a moment."}
      </p>
      {late && (
        <a className="cp-secondary" href={paths.account}>
          Go to your account
        </a>
      )}
    </div>
  );
}

// The receipt, straight after paying: what was bought, when it arrives and
// what it cost. Opened later, the order page shows the full details instead.
export function ConfirmedPurchase({ order }: { order: Order }) {
  const delivery = deliveries[order.delivery];
  return (
    <div className="cp-after">
      <Ring confirmed />
      <h1 id="order-title" tabIndex={-1}>
        Your order is confirmed.
      </h1>
      <p className="cp-after-lead">
        Thank you. Your order number is <strong>{orderNumber(order.id)}</strong>.
      </p>
      <div className="cp-receipt">
        <OrderLines items={order.items} />
        <dl>
          <div>
            <dt>Arrives</dt>
            <dd>{arrival(new Date(order.placed_at), order.delivery)}</dd>
          </div>
          <div>
            <dt>{delivery.title}</dt>
            <dd>{deliveryPrice(order.delivery_ore, formatPrice)}</dd>
          </div>
          <div className="cp-total">
            <dt>Total</dt>
            <dd>{formatPrice(order.total_ore / 100)}</dd>
          </div>
        </dl>
      </div>
      <div className="cp-placed-actions">
        <a className="cp-primary" href={paths.store}>
          Continue shopping
        </a>
        <a className="cp-secondary" href={paths.account}>
          View your orders
        </a>
      </div>
      <p className="cp-note">This is a demo. No money was taken and nothing will be shipped.</p>
    </div>
  );
}
