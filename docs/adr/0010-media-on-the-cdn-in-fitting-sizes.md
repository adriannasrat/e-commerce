# 10. Serve media from the storefront's CDN, in sizes that fit the screen

Date: 2026-11-12, sizes 2026-11-20 · Status: Accepted

## Context

Product pictures and films were full size everywhere, so a phone loaded the
same files as a large screen.

## Decision

Images and films live in a tracked `public/media` folder and ship with the
storefront to the CDN; each product's media are rows in `ProductMedia`, and
`VITE_MEDIA_BASE_URL` can point every path at object storage later. Scripts
make smaller copies: pictures at 640, 1280 and 1920 px, listed in
`media-sizes.json`, and films at 1280 and 720 px. Photos use `srcset`.
Product cut-outs are drawn in SVG to share one frame and crop, which has no
`srcset`, so they measure their drawn size, pick a copy, and wait until they
come near the screen. Phones play the 720 px films.

## Consequences

- A bag thumbnail loads 11 KB instead of 111 KB, and the films the store shows
  weigh 2.2 MB in all instead of 5.5 MB, less on phones.
- The copies are committed, so the scripts must be run again when a picture or
  film is replaced.
- The SVG cut-outs carry their own loading code; drawing them with `<img>`
  instead would be simpler but touches every page.
