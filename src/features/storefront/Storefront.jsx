import JournalFeature from "./shopping/JournalFeature";
import Highlights from "./ui/Highlights";
import Campaign from "./collections/Campaign";
import { collections } from "./collections/collections";
import StorefrontStyles from "./StorefrontStyles";
import StorefrontFooter from "./footer/StorefrontFooter";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, useNavigate } from "react-router-dom";
import useReveal from "./ui/useReveal";
import { ScopedCssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import SiteHeader from "./SiteHeader";
import HomeHero from "./HomeHero";
import theme from "./theme";
import ProductShowcase from "./ProductShowcase";
import PageErrorBoundary from "./PageErrorBoundary";
import { products } from "./products";
import useRoute from "./useRoute";
import useBag from "./bag/useBag";
import { AuthProvider } from "./auth/AuthContext";
import CatalogueGate from "./CatalogueGate";
import { LoadingBar, PageLoading } from "./ui/Loading";
import { paths } from "./routes";
import { createQueryClient } from "./queryClient";

// Every page but the home page loads when it is first visited, so the first
// visit downloads only what the home page needs.
const CategoryPage = lazy(() => import("./collections/CategoryPage"));
const HeadphoneCollection = lazy(() => import("./HeadphoneCollection"));
const ListeningStories = lazy(() => import("./ListeningStories"));
const ProductDetail = lazy(() => import("./ProductDetail"));
const CheckoutPage = lazy(() => import("./checkout/CheckoutPage"));
const OrderPage = lazy(() => import("./checkout/OrderPage"));
const AccountPage = lazy(() => import("./account/AccountPage"));
const BagPage = lazy(() => import("./bag/BagPage"));
const AddedToBag = lazy(() => import("./recommendations/AddedToBag"));
const SignInPage = lazy(() => import("./auth/SignInPage"));
const AdminApp = lazy(() => import("../admin/AdminApp"));

function NotFound({ title, detail, href, action }) {
  return (
    <section className="bag-page" aria-labelledby="not-found-title">
      <header className="bag-page-heading">
        <h1 id="not-found-title">{title}</h1>
        <p>{detail}</p>
        <a className="bag-button" href={href}>
          {action}
        </a>
      </header>
    </section>
  );
}

// Plain links stay plain <a href> elements. One handler at the root turns
// clicks on same-site links into client-side navigation, including links in
// dialogs and menus, and leaves new-tab clicks and in-page anchors alone.
function useLinkNavigation() {
  const navigate = useNavigate();
  return (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = event.target.closest?.("a[href]");
    if (!link || (link.target && link.target !== "_self")) return;
    if (link.hasAttribute("download")) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };
}

// Runs once an element is on the page. A page visited for the first time
// arrives a moment later, once its code has loaded. Returns a cleanup.
function whenPresent(selector, run) {
  const found = document.querySelector(selector);
  if (found) {
    run(found);
    return undefined;
  }
  const observer = new MutationObserver(() => {
    const element = document.querySelector(selector);
    if (!element) return;
    observer.disconnect();
    run(element);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

// The page for the current address, inside the shared header, footer and bag.
function StorefrontPages() {
  const route = useRoute();
  const { pathname } = route;
  const navigate = useNavigate();
  const followLink = useLinkNavigation();
  const bag = useBag();
  const main = useRef(null);
  useReveal(main, pathname);
  const productId = route.name === "product" ? route.id : null;
  const addedId = route.name === "added" ? route.id : null;
  const category =
    route.name === "collection"
      ? { id: route.id, section: route.section }
      : null;
  const categoryId = category?.id;
  const isCatalog = route.name === "store" || route.name === "compare";
  const isCompare = route.name === "compare";
  const isJournal = route.name === "journal";
  const isBag = route.name === "bag";
  const isSignUp = route.name === "signUp";
  const isSignIn = route.name === "signIn" || isSignUp;
  const isNotFound = route.name === "notFound";
  const isCheckout = route.name === "checkout";
  const orderId = route.name === "order" ? route.id : null;
  const isAccount = route.name === "account";
  function addToBag(id) {
    bag.add(id);
    navigate(paths.added(id));
  }
  // Checkout opens once the bag holds the model, so it never shows empty.
  async function buyNow(id) {
    await bag.add(id);
    navigate(paths.checkout);
  }
  const addedProduct = products.find((item) => item.id === addedId);
  const product = products.find((item) => item.id === productId);
  const pageName =
    product?.name ||
    (categoryId && collections[categoryId].name) ||
    (addedId !== null && "Your selection") ||
    (isBag && "Your bag") ||
    (isCheckout && "Checkout") ||
    (orderId !== null && "Your order") ||
    (isAccount && "Your account") ||
    (isSignIn && (isSignUp ? "Sign up" : "Sign in")) ||
    (isCatalog && "The collection") ||
    (isJournal && "Listening journal") ||
    (isNotFound && "Page not found") ||
    "Home";
  useEffect(() => {
    const previousTitle = document.title;
    document.title =
      pageName === "Home" ? "RESONANCE" : `${pageName} — RESONANCE`;
    return () => {
      document.title = previousTitle;
    };
  }, [pageName]);
  useLayoutEffect(() => {
    if (
      productId !== null ||
      isBag ||
      isCheckout ||
      orderId !== null ||
      isAccount ||
      isSignIn ||
      addedId !== null ||
      categoryId
    )
      return;
    if (isCompare) {
      return whenPresent("#compare-all-title", (heading) => {
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: "start", behavior: "instant" });
      });
    }
    if (isCatalog || isJournal || isNotFound) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return whenPresent("main h1", (heading) => heading.focus({ preventScroll: true }));
    }
    document
      .getElementById("site-home")
      ?.scrollIntoView({ behavior: "instant" });
  }, [
    pathname,
    productId,
    isBag,
    isCheckout,
    orderId,
    isAccount,
    addedId,
    isSignIn,
    categoryId,
    isCompare,
    isCatalog,
    isJournal,
    isNotFound,
  ]);

  return (
    <ThemeProvider theme={theme}>
      <StorefrontStyles />
      <ScopedCssBaseline
        className="storefront"
        id="site-home"
        onClick={followLink}
      >
        <a
          className="site-skip"
          href="#site-main"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById("site-main")?.focus();
          }}
        >
          Skip to content
        </a>
        <LoadingBar />
        <div className="site-shell">
          <SiteHeader bag={bag} />
          <main id="site-main" tabIndex={-1} ref={main}>
            <PageErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageLoading />}>
            {bag.error && (
              <p className="bag-error" role="alert">
                {bag.error}
              </p>
            )}
            {productId !== null ? (
              product ? (
                <ProductDetail
                  key={product.id}
                  product={product}
                  onAddToBag={addToBag}
                  onBuyNow={buyNow}
                />
              ) : (
                <NotFound
                  title="Product not found."
                  detail="This model may have moved. The rest of the collection is still here."
                  href={paths.store}
                  action="Back to the collection"
                />
              )
            ) : null}
            {category && <CategoryPage key={category.id} {...category} />}
            {isBag && <BagPage bag={bag} />}
            {isCheckout && <CheckoutPage bag={bag} />}
            {orderId !== null && <OrderPage key={orderId} id={orderId} />}
            {isAccount && <AccountPage />}
            {isSignIn && <SignInPage mode={isSignUp ? "sign-up" : "sign-in"} />}
            {addedId !== null &&
              (addedProduct ? (
                <AddedToBag product={addedProduct} bag={bag} />
              ) : (
                <NotFound
                  title="Selection not found."
                  detail="Everything you added is still waiting in your bag."
                  href={paths.bag}
                  action="Review bag"
                />
              ))}
            {isCatalog && <HeadphoneCollection onAddToBag={addToBag} />}
            {isJournal && <ListeningStories />}
            {isNotFound && (
              <NotFound
                title="Page not found."
                detail="This address does not lead anywhere. The collection is still here."
                href={paths.store}
                action="Back to the collection"
              />
            )}
            <div className="rx-home" hidden={route.name !== "home"}>
              <HomeHero />
              <Campaign category="over-ear" />
              <Campaign category="in-ear" />
              <ProductShowcase />
              <Highlights />
              <JournalFeature />
            </div>
            </Suspense>
            </PageErrorBoundary>
          </main>
          <StorefrontFooter currentPage={pageName} />
        </div>
      </ScopedCssBaseline>
    </ThemeProvider>
  );
}

// The admin interface shares the session and the addresses, and nothing else.
function Pages() {
  if (useRoute().name === "admin") {
    return (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    );
  }
  return (
    <CatalogueGate>
      <StorefrontPages />
    </CatalogueGate>
  );
}

export default function Storefront() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Pages />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
