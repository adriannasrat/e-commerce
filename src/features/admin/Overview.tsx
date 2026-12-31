import { useQuery } from "@tanstack/react-query";
import { api } from "../storefront/api";
import { Spinner } from "../storefront/ui/Loading";

interface Attention {
  orders_to_pack: number;
  unpaid_orders: number;
  low_stock: { id: number; title: string; stock_quantity: number }[];
}

// Only what is waiting is listed, so an empty list means a quiet day.
const tasks = ({ orders_to_pack, unpaid_orders, low_stock }: Attention) =>
  [
    { count: orders_to_pack, title: "Orders to pack", detail: "Paid and waiting to be sent" },
    {
      count: low_stock.length,
      title: "Products low in stock",
      detail: low_stock.map((product) => `${product.title} ${product.stock_quantity}`).join(", "),
    },
    { count: unpaid_orders, title: "Unpaid orders", detail: "Cancelled when their payment page closes" },
  ].filter(({ count }) => count > 0);

function NeedsYou() {
  const attention = useQuery({
    queryKey: ["admin", "attention"],
    queryFn: () => api<Attention>("GET", "/admin/attention"),
  });
  if (attention.isPending) {
    return (
      <p className="ad-muted" role="status">
        <Spinner />
        Loading…
      </p>
    );
  }
  if (attention.isError) {
    return (
      <div role="alert">
        <p className="ad-muted">We could not load this.</p>
        <button type="button" className="ad-button" onClick={() => attention.refetch()}>
          Try again
        </button>
      </div>
    );
  }
  const waiting = tasks(attention.data);
  if (!waiting.length) return <p className="ad-muted">Nothing needs you right now.</p>;
  return (
    <ul className="ad-tasks">
      {waiting.map(({ count, title, detail }) => (
        <li key={title}>
          <strong>{count}</strong>
          <span>
            {title}
            <small>{detail}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Overview() {
  return (
    <>
      <h1>Overview</h1>
      <section className="ad-card" aria-labelledby="needs-you">
        <h2 id="needs-you">Needs you</h2>
        <NeedsYou />
      </section>
    </>
  );
}
