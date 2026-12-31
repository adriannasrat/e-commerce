import { fireEvent, render, screen } from "@testing-library/react";
import Storefront from "../storefront/Storefront";
import { mockApi } from "../storefront/testApi";

const admin = { id: 1, email: "owner@example.test", role: "admin" };

beforeEach(() => {
  window.scrollTo = vi.fn();
  window.history.replaceState({}, "", "/admin");
});

test("a guest is asked to sign in and comes back here", async () => {
  render(<Storefront />);
  await screen.findByRole("heading", { name: "Sign in to manage the store." });
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/sign-in?return=%2Fadmin",
  );
});

// No answer is set up for /admin/attention, so asking for it would fail.
test("a customer is turned away before anything about the store is asked for", async () => {
  mockApi.on("GET /users/me", 200, { ...admin, email: "ada@example.test", role: "customer" });
  render(<Storefront />);
  await screen.findByRole("heading", { name: "This account cannot manage the store." });
  expect(screen.getByText(/ada@example.test/)).toBeInTheDocument();
  expect(screen.queryByText("Overview")).toBeNull();
});

test("an admin sees what is waiting, and signing out closes the admin", async () => {
  mockApi.on("GET /users/me", 200, admin);
  mockApi.on("POST /users/signout", 200, null);
  mockApi.on("GET /admin/attention", 200, {
    orders_to_pack: 4,
    unpaid_orders: 0,
    low_stock: [{ id: 6, title: "Halo", stock_quantity: 3 }],
  });
  render(<Storefront />);
  const tasks = await screen.findAllByRole("listitem");
  expect(tasks.map((task) => task.textContent)).toEqual([
    "4Orders to packPaid and waiting to be sent",
    "1Products low in stockHalo 3",
  ]);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  await screen.findByRole("heading", { name: "Sign in to manage the store." });
});

test("a failed load offers another try, and a quiet day says so", async () => {
  mockApi.on("GET /users/me", 200, admin);
  mockApi.on("GET /admin/attention", 500, { error: "Something went wrong" });
  render(<Storefront />);
  const retry = await screen.findByRole("button", { name: "Try again" });
  mockApi.on("GET /admin/attention", 200, { orders_to_pack: 0, unpaid_orders: 0, low_stock: [] });
  fireEvent.click(retry);
  expect(await screen.findByText("Nothing needs you right now.")).toBeInTheDocument();
});
