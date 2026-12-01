const styles = [
  {
    ".storefront-status": {
      display: "grid",
      placeItems: "center",
      minHeight: "100svh",
      padding: "24px",
      textAlign: "center",
      fontSize: "17px",
      color: "var(--rx-muted)",
    },
  },
  { ".storefront-status p": { margin: "0 0 16px" } },
  // A full screen tall, so the footer stays below the fold while the page loads
  // and does not jump when it arrives.
  { ".rx-page-loading": { minHeight: "100svh", justifyContent: "center", color: "var(--rx-muted)" } },
  {
    ".storefront-loading": {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "20px",
    },
  },
  {
    ".bag-error": {
      margin: 0,
      padding: "12px 22px",
      textAlign: "center",
      fontSize: "14px",
      color: "#fff",
      background: "var(--rx-accent)",
    },
  },
];

export default styles;
