import { collectionHref, collectionModels } from "./collections/collections";
import { formatPrice } from "./products";
import FilmToggle from "./ui/FilmToggle";
import { films } from "./ui/films";
import useFilm from "./ui/useFilm";
import FilmVideo from "./ui/FilmVideo";
import { paths } from "./routes";

const film = films.home;

// The first thing on the site: one line, two actions, and a film that plays
// once and rests on its last frame.
export default function HomeHero() {
  const { failed, ended, playing, toggle, videoProps } = useFilm();
  const fromPrice = Math.min(
    ...collectionModels("over-ear").map((model) => model.price),
  );
  return (
    <section className="site-hero" aria-labelledby="site-headline">
      <div className="site-hero-copy">
        <h1 id="site-headline" className="rx-hero-title">
          Less noise. More feeling.
        </h1>
        <p className="rx-hero-sub">Over-ear headphones, made for the long listen.</p>
        <p className="site-hero-price">From {formatPrice(fromPrice)}</p>
        <div className="rx-actions">
          <a className="rx-btn" href={collectionHref("over-ear")}>
            Learn more{" "}<span className="site-sr-only">about over-ear headphones</span>
          </a>
          <a className="rx-btn rx-btn--ghost" href={paths.store}>
            Shop all
          </a>
        </div>
      </div>
      {!failed && (
        <div className="site-hero-film">
          <FilmVideo {...videoProps} film={film} preload="metadata" />
          <FilmToggle playing={playing} ended={ended} onClick={toggle} />
        </div>
      )}
    </section>
  );
}
