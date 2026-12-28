import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import GlobalStyles from "@mui/material/GlobalStyles";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import { ApiError, api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { formatPrice } from "../products";
import { PageLoading } from "../ui/Loading";
import { ConfirmedMark, ProcessingPurchase } from "./AfterPayment";
import OrderLines from "./OrderLines";
import { paths } from "../routes";
import { checkoutStyles } from "./checkout.styles";
import { PaymentActions } from "./PendingPayment";
import {
  type Order,
  arrival,
  deliveries,
  deliveryPrice,
  formatDate,
  orderNumber,
  orderStages,
  statusLabel,
} from "./orderDetails";

// What the page says at each step. Straight after paying, it confirms the
// purchase; opened later, it shows how far the order has come.
function headline(order: Order, justPaid: boolean) {
  if (justPaid) {
    return ["Your order is confirmed.", "Thank you. You can find it in your account at any time."];
  }
  if (order.status === "paid") return ["Your order is placed.", ""];
  if (order.status === "cancelled") {
    return [
      "This order was cancelled.",
      "The payment was cancelled or not completed in time, so nothing was charged.",
    ];
  }
  return [
    "Complete your payment.",
    "Your items are reserved for 30 minutes while you pay.",
  ];
}

function OrderDetails({
  order,
  returnedFromStripe,
}: {
  order: Order;
  returnedFromStripe: boolean;
}) {
  const placedAt = new Date(order.placed_at);
  const delivery = deliveries[order.delivery];
  const justPaid = returnedFromStripe && order.status === "paid";
  const [title, detail] = headline(order, justPaid);
  return (
    <div className="cp-placed">
      {justPaid && <ConfirmedMark />}
      <h1 id="order-title" tabIndex={-1}>
        {title}
      </h1>
      <p className="cp-placed-lead">
        Order <strong>{orderNumber(order.id)}</strong> · {formatDate(placedAt)}
        {detail && (
          <>
            <br />
            {detail}
          </>
        )}
      </p>
      {order.status !== "cancelled" && !justPaid && (
        <ol className="cp-progress" aria-label="Order progress">
          {orderStages(order.status).map(({ label, done }) => (
            <li key={label} data-done={done}>
              <span className="cp-dot" />
              {label}
              {done && <span className="site-sr-only"> (done)</span>}
            </li>
          ))}
        </ol>
      )}
      <div className="cp-placed-card">
        <div className="cp-placed-delivery">
          <LocalShippingOutlined />
          <span>
            <strong>Arrives {arrival(placedAt, order.delivery)}</strong>
            <span>{delivery.title} to Storgatan 1, Stockholm</span>
          </span>
          <span className="cp-status">{statusLabel[order.status]}</span>
        </div>
        <OrderLines items={order.items} />
        <dl>
          <div>
            <dt>Delivery</dt>
            <dd>{deliveryPrice(order.delivery_ore, formatPrice)}</dd>
          </div>
          <div className="cp-total">
            <dt>Total</dt>
            <dd>{formatPrice(order.total_ore / 100)}</dd>
          </div>
        </dl>
      </div>
      {order.status === "pending" ? (
        <div className="cp-placed-payment">
          <PaymentActions orderId={order.id} />
        </div>
      ) : (
        <div className="cp-placed-actions">
          <a className="cp-primary" href={paths.store}>
            Continue shopping
          </a>
          {justPaid && (
            <a className="cp-secondary" href={paths.account}>
              View your orders
            </a>
          )}
        </div>
      )}
      <p className="cp-note">
        Payments run through Stripe in test mode. No real card is charged and
        nothing is shipped.
      </p>
    </div>
  );
}

function Message({
  title,
  detail,
  href,
  action,
}: {
  title: string;
  detail: string;
  href: string;
  action: string;
}) {
  return (
    <div className="cp-empty">
      <h1 id="order-title" tabIndex={-1}>
        {title}
      </h1>
      <p>{detail}</p>
      <a className="cp-primary" href={href}>
        {action}
      </a>
    </div>
  );
}

const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;

export default function OrderPage({ id }: { id: string }) {
  const { user } = useAuth() as { user: { id: number } | null | undefined };
  const returnedFromStripe =
    new URLSearchParams(useLocation().search).get("payment") === "done";
  const order = useQuery({
    queryKey: ["order", user?.id, id],
    // Straight after paying, the API asks Stripe itself whether it went through.
    queryFn: () =>
      returnedFromStripe
        ? api<Order>("POST", `/orders/${encodeURIComponent(id)}/confirm`)
        : api<Order>("GET", `/orders/${encodeURIComponent(id)}`),
    enabled: Boolean(user),
    retry: false,
    // Until Stripe confirms or the hold expires, the order is checked again.
    // Straight after paying, a failed check is no reason to stop asking, and
    // the first checks come quickly.
    refetchInterval: ({ state }) => {
      const waiting = state.data
        ? state.data.status === "pending"
        : returnedFromStripe && !isMissing(state.error);
      if (!waiting) return false;
      const checks = state.dataUpdateCount + state.errorUpdateCount;
      return returnedFromStripe && checks < 5 ? 1000 : 3000;
    },
  });
  // Once paid, the server has emptied the bag, so it is loaded again.
  const queryClient = useQueryClient();
  const paid = order.data?.status === "paid";
  useEffect(() => {
    if (paid) queryClient.invalidateQueries({ queryKey: ["cart"] });
  }, [paid, queryClient]);
  const processing =
    returnedFromStripe &&
    user !== null &&
    (order.data ? order.data.status === "pending" : !isMissing(order.error));
  const root = useRef<HTMLElement>(null);
  const shown = user === null || Boolean(order.data) || order.isError;
  // Each new view starts at its heading, so a screen reader hears it.
  useLayoutEffect(() => {
    if (!shown && !processing) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    root.current
      ?.querySelector<HTMLElement>("h1")
      ?.focus({ preventScroll: true });
  }, [shown, processing]);

  const signIn = `${paths.signIn}?return=${encodeURIComponent(paths.order(id))}`;
  return (
    <section className="cp" aria-labelledby="order-title" ref={root}>
      <GlobalStyles styles={checkoutStyles} />
      {user === null ? (
        <Message
          title="Sign in to see this order."
          detail="Orders are only shown to the account that placed them."
          href={signIn}
          action="Sign in"
        />
      ) : processing ? (
        <ProcessingPurchase />
      ) : order.data ? (
        <OrderDetails
          order={order.data}
          returnedFromStripe={returnedFromStripe}
        />
      ) : order.isError ? (
        <Message
          title="Order not found."
          detail="This order does not exist, or belongs to another account."
          href={paths.store}
          action="Back to the collection"
        />
      ) : (
        <PageLoading />
      )}
    </section>
  );
}
