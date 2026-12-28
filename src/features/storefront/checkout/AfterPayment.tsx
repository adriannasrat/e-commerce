import { useEffect, useState } from "react";
import { paths } from "../routes";
import { Spinner } from "../ui/Loading";

// Stripe usually confirms within a few seconds. After this long the page says
// that it is late, so nobody wonders whether to pay again.
const LATE_AFTER_MS = 15000;

// Shown to a visitor back from Stripe until its confirmation reaches the API.
export function ProcessingPurchase() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), LATE_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="cp-processing">
      <Spinner large />
      <h1 id="order-title" tabIndex={-1}>
        Processing your purchase.
      </h1>
      <p role="status">
        {late
          ? "The confirmation is taking longer than usual. Your order is saved, so please do not pay again. It will also show up in your account."
          : "This takes a few seconds. Please keep this page open."}
      </p>
      {late && (
        <a className="cp-secondary" href={paths.account}>
          Go to your account
        </a>
      )}
    </div>
  );
}

// A ring and a tick that draw themselves once. The heading says the same.
export function ConfirmedMark() {
  return (
    <svg className="cp-confirmed-mark" viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="36" r="33" pathLength="1" />
      <path d="M23 37.5 32.5 47 50 27.5" pathLength="1" />
    </svg>
  );
}
