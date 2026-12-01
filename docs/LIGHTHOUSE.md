# Lighthouse results

Measured on 1 December 2026 against the live site,
[resonance-commerce.vercel.app](https://resonance-commerce.vercel.app), with
Lighthouse 12.8 in headless Chrome. Each page was run three times on each form
factor and the median is shown. Mobile uses Lighthouse's default throttling: a
slow 4G connection and a CPU four times slower than the test machine. Desktop
uses its desktop preset.

## Results

### Mobile

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS | Transferred |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home `/` | 97 | 100 | 100 | 100 | 1.7 s | 2.1 s | 81 ms | 0 | 431 KB |
| Collection `/store` | 99 | 100 | 100 | 100 | 1.7 s | 1.8 s | 49 ms | 0 | 516 KB |
| Product `/product/form-05` | 97 | 100 | 100 | 100 | 1.7 s | 2.0 s | 111 ms | 0 | 295 KB |
| Sign in `/sign-in` | 97 | 100 | 100 | 100 | 1.7 s | 2.0 s | 112 ms | 0 | 246 KB |

### Desktop

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS | Transferred |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home `/` | 99 | 100 | 100 | 100 | 0.4 s | 0.5 s | 0 ms | 0 | 632 KB |
| Collection `/store` | 100 | 100 | 100 | 100 | 0.4 s | 0.4 s | 0 ms | 0 | 605 KB |
| Product `/product/form-05` | 100 | 100 | 100 | 100 | 0.4 s | 0.4 s | 0 ms | 0 | 264 KB |
| Sign in `/sign-in` | 100 | 96 * | 100 | 100 | 0.4 s | 0.4 s | 0 ms | 0 | 308 KB |

\* One line of small grey text on the wide sign-in panel measured 4.42:1
against the 4.5:1 that WCAG AA asks for. It was darkened in the same change
that added this page.

The checkout, bag, order and account pages need a signed-in session and a bag,
so they are not measured here. They share the same code, styles and loading as
the pages above.

## Before and after

The first run, earlier the same day, found real problems. Mobile medians:

| Page | Performance | Accessibility | Best practices | SEO | CLS |
| --- | --- | --- | --- | --- | --- |
| Home | 98 → 97 | 87 → 100 | 96 → 100 | 92 → 100 | 0 → 0 |
| Collection | 82 → 99 | 100 → 100 | 96 → 100 | 92 → 100 | 0.34 → 0 |
| Product | 80 → 97 | 100 → 100 | 96 → 100 | 91 → 100 | 0.34 → 0 |
| Sign in | 87 → 97 | 96 → 100 | 96 → 100 | 91 → 100 | 0.20 → 0 |

What was fixed:

- **Layout shift.** Pages other than the home page load on first visit. While
  one loaded, its placeholder was shorter than the screen, so the footer showed
  and then jumped down. The placeholder is now a full screen tall, which took
  the shift from 0.34 to 0 and most of the performance score with it.
- **Contrast.** Small grey text on the graphite cards measured 4.24:1. It now
  measures about 6:1.
- **Touch targets.** The highlight carousel's dots were 8 px. Each is now a
  24 px target, drawn the same way.
- **Carousel roles.** The slides were list items with a `group` role, which is
  not allowed on `<li>`. They are now plain grouped slides, as in the WAI-ARIA
  carousel pattern.
- **Link text.** Every *Learn more* link now names its model for screen
  readers, such as *Learn more about Atlas*.
- **Console errors.** Every page asked the API who was signed in, and a guest
  got a 401 that the browser logged as an error. A guest now gets `null`.

## What is left

Lighthouse still lists small savings: about 30 KB of JavaScript and 18 KB of CSS
the first page does not use, and about 19 KB from serving a few images in a
newer format. None changes a score, so they are left for now.

These are lab results from one machine and network. Scores move a point or two
between runs, which is why the median of three is shown. Field data from real
visitors would need traffic the demo does not have.

## How to repeat

```bash
npx lighthouse@12 https://resonance-commerce.vercel.app/store --view
npx lighthouse@12 https://resonance-commerce.vercel.app/store --preset=desktop --view
```
