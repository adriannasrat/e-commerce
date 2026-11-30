import StorefrontDialog from "./StorefrontDialog";
import { IconButton, Fade, useMediaQuery } from "@mui/material";
import MenuGlyph from "./MenuGlyph";
import { navigationLinks } from "./navigationLinks";
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutward";

export default function SiteMenu({ open, onClose, togglePosition }) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  return (
    <StorefrontDialog
      fullScreen
      keepMounted
      open={open}
      onClose={onClose}
      aria-labelledby="site-menu-title"
      TransitionComponent={Fade}
      transitionDuration={reducedMotion ? 0 : { enter: 420, exit: 420 }}
      PaperProps={{ className: "site-menu", "data-open": open }}
    >
      <div className="site-menu-top">
        <IconButton
          className="site-menu-toggle"
          style={togglePosition}
          aria-label="Close navigation"
          onClick={onClose}
        >
          <MenuGlyph open={open} />
        </IconButton>
      </div>
      <nav aria-label="Main navigation" className="site-menu-content">
        <h2 id="site-menu-title">Explore RESONANCE</h2>
        {navigationLinks.map((link, index) => (
          <a
            key={link.href}
            href={link.href}
            onClick={onClose}
            className="site-menu-link"
            style={{ "--order": index }}
          >
            <span className="site-menu-number">0{index + 1}</span>
            <span>
              <strong>{link.title}</strong>
              <small>{link.detail}</small>
            </span>
            <ArrowOutwardIcon aria-hidden="true" />
          </a>
        ))}
      </nav>
      <div className="site-menu-bottom">
        <span>Personal audio. Individual taste.</span>
        <span>A concept storefront</span>
      </div>
    </StorefrontDialog>
  );
}
