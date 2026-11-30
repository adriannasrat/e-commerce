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
  { ".rx-page-loading": { minHeight: "60vh", justifyContent: "center", color: "var(--rx-muted)" } },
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
