import { arrival, orderNumber, orderStages } from "./orderDetails";

test("order numbers are padded and prefixed", () => {
  expect(orderNumber(42)).toBe("RS-000042");
});

test("arrival counts working days only", () => {
  // Wednesday 18 November 2026.
  const placed = new Date(2026, 10, 18, 12);
  expect(arrival(placed, "express")).toBe("19 November");
  expect(arrival(placed, "standard")).toBe("20–24 November");
  // Thursday 26 November: the weekend is skipped and the range crosses a month.
  expect(arrival(new Date(2026, 10, 26, 12), "standard")).toBe("30 November – 2 December");
});

test("a paid order has passed placed and paid", () => {
  const done = (order: Parameters<typeof orderStages>[0]) => orderStages(order).map((stage) => stage.done);
  const sent = "2026-11-19T10:00:00Z";
  expect(done({ status: "pending", shipped_at: null, delivered_at: null })).toEqual([true, false, false, false]);
  expect(done({ status: "paid", shipped_at: null, delivered_at: null })).toEqual([true, true, false, false]);
  expect(done({ status: "paid", shipped_at: sent, delivered_at: null })).toEqual([true, true, true, false]);
  expect(done({ status: "paid", shipped_at: sent, delivered_at: sent })).toEqual([true, true, true, true]);
});
