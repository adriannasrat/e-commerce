import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import HomeHero from "./HomeHero";
import { films } from "./ui/films";

let play;
let setInView;
beforeEach(() => {
  play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  window.IntersectionObserver = vi.fn(function (handler) {
    setInView = (isIntersecting) => handler([{ isIntersecting }]);
    return { observe: vi.fn(), disconnect: vi.fn() };
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  delete window.IntersectionObserver;
});

test("the hero leads to the over-ear page and the store", () => {
  render(<HomeHero />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Less noise. More feeling.");
  expect(screen.getByRole("link", { name: "Learn more about over-ear headphones" })).toHaveAttribute("href", "/over-ear");
  expect(screen.getByRole("link", { name: "Shop all" })).toHaveAttribute("href", "/store");
});

test("the hero film plays once, rests on its last frame and can be replayed", () => {
  render(<HomeHero />);
  const video = screen.getByLabelText(films.home.description);
  expect(video.loop).toBe(false);
  setInView(true);
  expect(play).toHaveBeenCalledTimes(1);

  fireEvent.play(video);
  fireEvent.pause(video);
  fireEvent.ended(video);
  vi.spyOn(video, "ended", "get").mockReturnValue(true);
  setInView(false);
  setInView(true);
  expect(play).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole("button", { name: "Replay film" }));
  expect(play).toHaveBeenCalledTimes(2);
});

test("the hero keeps its message if the film cannot load", () => {
  render(<HomeHero />);
  // Neither copy could play: the last source reports it.
  fireEvent.error(screen.getByLabelText(films.home.description).querySelector("source:last-of-type"));
  expect(screen.getByRole("link", { name: "Learn more about over-ear headphones" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /film/ })).toBeNull();
});
