// Feature styles consumed by StorefrontStyles through MUI GlobalStyles.
const styles = [
  {
    ".site-menu-glyph": {
      position: "relative",
      display: "block",
      width: "20px",
      height: "20px",
    },
  },
  {
    ".site-menu-glyph > span": {
      position: "absolute",
      inset: "9px 0 auto",
      height: "1.5px",
      transition: "transform 0.14s var(--ease-in-out) 0.14s",
    },
  },
  {
    ".site-menu-glyph > span:first-of-type": {
      transform: "translateY(-3px)",
    },
  },
  {
    ".site-menu-glyph > span:last-child": {
      transform: "translateY(3px)",
    },
  },
  {
    ".site-menu-glyph i": {
      display: "block",
      width: "20px",
      height: "1.5px",
      borderRadius: "2px",
      background: "currentColor",
      transition: "transform 0.14s var(--ease-out)",
    },
  },
  {
    '.site-menu-glyph[data-open="true"] > span': {
      transform: "translateY(0)",
      transitionDelay: "0s",
    },
  },
  {
    '.site-menu-glyph[data-open="true"] i': {
      transitionDelay: "0.14s",
    },
  },
  {
    '.site-menu-glyph[data-open="true"] > span:first-of-type i': {
      transform: "rotate(45deg)",
    },
  },
  {
    '.site-menu-glyph[data-open="true"] > span:last-child i': {
      transform: "rotate(-45deg)",
    },
  },
  {
    "@media (prefers-reduced-motion: reduce)": [
      {
        ".site-menu-glyph > span,\n  .site-menu-glyph i": {
          transition: "none",
        },
      },
    ],
  },
];

export default styles;
