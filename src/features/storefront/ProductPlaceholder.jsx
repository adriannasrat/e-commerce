
export default function ProductPlaceholder({ finish }) {
  return (
    <div
      className={`site-product site-product--${finish}`}
      aria-hidden="true"
    >
      <div className="site-product-guide" />
      <div className="site-headphones">
        <div className="site-headband" />
        <div className="site-earcup site-earcup--left">
          <span />
        </div>
        <div className="site-earcup site-earcup--right">
          <span />
        </div>
      </div>
      <div className="site-product-shadow" />
    </div>
  );
}
