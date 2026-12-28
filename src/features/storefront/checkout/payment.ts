// Leaves the storefront for Stripe's hosted payment page. A module of its own
// so tests can follow the redirect without leaving the page.
export function goToPayment(url: string) {
  window.location.assign(url);
}
