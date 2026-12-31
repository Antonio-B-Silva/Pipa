import { interpolate } from "motion";

/** Where the kite rests and where whoever holds the line stands, in the scene's units. */
const REST = { x: 320, y: 168 };
const HAND = { x: 128, y: 392 };
/** From the middle of the kite to the knot where the line is tied. */
const KNOT = 92;

/** Seconds until Rabiola has arrived, and those of each lap of the idle flight after it. */
export const ARRIVAL = 3.2;
const IDLE = 6;

type Ease = (p: number) => number;
const sineOut: Ease = (p) => Math.sin((p * Math.PI) / 2);
const sineInOut: Ease = (p) => (1 - Math.cos(p * Math.PI)) / 2;
const quadIn: Ease = (p) => p * p;
const quadOut: Ease = (p) => 1 - (1 - p) ** 2;
const quadInOut: Ease = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2);
const cubicOut: Ease = (p) => 1 - (1 - p) ** 3;
/** Goes past the end and comes back. */
const back = (over: number): Ease => (p) => 1 + (p - 1) ** 2 * ((over + 1) * (p - 1) + over);
/** Swings around the end, less each time. */
const spring: Ease = (p) => (p === 1 ? 1 : 2 ** (-10 * p) * Math.sin(((p - 0.1375) * 2 * Math.PI) / 0.55) + 1);

/** The value at each moment, and how it goes from one to the next. */
const track = (at: number[], values: number[], ease: Ease | Ease[]) => interpolate(at, values, { ease });
/** Values evenly spread from `start`, slowing down at each one. */
const sway = (start: number, seconds: number, values: number[]) => track(values.map((_, i) => start + (seconds * i) / (values.length - 1)), values, quadInOut);

// Up and across, past the resting place, then back to it.
const PATH = [0.1, 1, 1.75, 2.85];
const arrive = {
  x: track(PATH, [700, 452, 262, REST.x], [sineOut, sineInOut, spring]),
  y: track(PATH, [440, 96, 196, REST.y], [sineInOut, sineInOut, spring]),
  turn: track(PATH, [58, -26, 20, 8], [sineInOut, sineInOut, spring]),
  size: track(PATH, [0.35, 0.8, 1.04, 1], [sineInOut, sineInOut, spring]),
  bow: sway(0.2, 2.6, [0, 34, -30, 22, -12, 0]),
  mouth: track([2.55, 2.95], [0.35, 1], back(2.5)),
  hello: track([2.7, 3.2], [0, 1], back(1.8)),
  gusts: [0.15, 0.33].map((start) => track([start, start + 1.1], [200, -200], quadInOut)),
  clouds: [0, 0.15].map((start) => track([start, start + 1.4], [0, 1], cubicOut)),
};
// Starts and ends in the same pose, so it can go around forever.
const idle = {
  y: sway(0, IDLE, [REST.y, REST.y - 12, REST.y, REST.y + 8, REST.y]),
  turn: sway(0, IDLE, [8, 13, 8, 2, 8]),
  bow: sway(0, IDLE, [0, -14, 10, -8, 0]),
  clouds: sway(0, IDLE, [0, -10, 0]),
};
const blink = (start: number) => track([start, start + 0.07, start + 0.19], [1, 0.08, 1], [quadIn, quadOut]);
const BLINKS = [2.25, 2.5].map(blink);
const IDLE_BLINKS = [1.8, 4.6, 4.85].map(blink);

/** Rabiola arrives on the wind, brakes, sees whoever is there and says hello. Everything
    comes from the time alone: the app gives it the clock, and the film, each frame. */
export function flight(root: Element) {
  const parts = (name: string) => [...root.querySelectorAll<SVGElement>(`[data-part=${name}]`)];
  const [[kite], [line], [bow], [mouth], [hello]] = ["kite", "line", "bow", "mouth", "hello"].map(parts);
  const [eyes, clouds, gusts] = ["eye", "cloud", "gust"].map(parts);

  return (seconds: number) => {
    const t = Math.min(seconds, ARRIVAL);
    const lap = Math.max(0, seconds - ARRIVAL) % IDLE;
    const flying = seconds < ARRIVAL;
    const x = arrive.x(t), size = arrive.size(t);
    const y = flying ? arrive.y(t) : idle.y(lap);
    const turn = flying ? arrive.turn(t) : idle.turn(lap);
    kite.setAttribute("transform", `translate(${x} ${y}) rotate(${turn}) scale(${size})`);

    // The line hangs between the hand and the knot, looser when the kite is near.
    const angle = (turn * Math.PI) / 180;
    const knot = { x: x - Math.sin(angle) * KNOT * size, y: y + Math.cos(angle) * KNOT * size };
    const slack = Math.max(12, 90 - Math.hypot(knot.x - HAND.x, knot.y - HAND.y) / 5);
    line.setAttribute("d", `M${HAND.x} ${HAND.y}Q${(HAND.x + knot.x) / 2 + 14} ${(HAND.y + knot.y) / 2 + slack} ${knot.x} ${knot.y}`);

    bow.style.transform = `rotate(${flying ? arrive.bow(t) : idle.bow(lap)}deg)`;
    const open = Math.min(...(flying ? BLINKS : IDLE_BLINKS).map((lid) => lid(flying ? t : lap)));
    for (const eye of eyes) eye.style.transform = `scaleY(${open})`;
    mouth.style.transform = `scaleY(${arrive.mouth(t)})`;
    hello.style.transform = `scale(${arrive.hello(t)})`;
    hello.style.opacity = String(arrive.hello(t));
    gusts.forEach((gust, i) => { gust.style.strokeDashoffset = String(arrive.gusts[i](t)); });
    clouds.forEach((cloud, i) => {
      const here = arrive.clouds[i](t);
      cloud.style.opacity = String(here);
      cloud.style.transform = `translateX(${(1 - here) * 60 + idle.clouds(lap)}px)`;
    });
  };
}
