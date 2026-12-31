import gsap from "gsap";

/** Where the kite rests and where whoever holds the line stands, in the scene's units. */
const REST = { x: 320, y: 168 };
const HAND = { x: 128, y: 392 };
/** From the middle of the kite to the knot where the line is tied. */
const KNOT = 92;

/** Once the arrival is over, one lap of the idle flight takes this long. */
export const IDLE = 6;

/** Rabiola arrives on the wind, brakes, sees whoever is there and says hello. The
    timeline is born paused: the app plays it, the film seeks it frame by frame. */
export function welcome(root: Element) {
  const q = gsap.utils.selector(root);
  const kite = q("[data-part=kite]")[0] as unknown as SVGGElement;
  const line = q("[data-part=line]")[0] as unknown as SVGPathElement;
  const lids = q("[data-part=eye]");
  const [bow, mouth, clouds, gusts, hello] = ["bow", "mouth", "cloud", "gust", "hello"].map((name) => q(`[data-part=${name}]`));

  // The line hangs between the hand and the knot, looser when the kite is near.
  const tie = () => {
    const at = { x: Number(gsap.getProperty(kite, "x")), y: Number(gsap.getProperty(kite, "y")) };
    const turn = (Number(gsap.getProperty(kite, "rotation")) * Math.PI) / 180;
    const size = Number(gsap.getProperty(kite, "scaleX"));
    const knot = { x: at.x - Math.sin(turn) * KNOT * size, y: at.y + Math.cos(turn) * KNOT * size };
    const slack = Math.max(12, 90 - Math.hypot(knot.x - HAND.x, knot.y - HAND.y) / 5);
    line.setAttribute("d", `M${HAND.x} ${HAND.y}Q${(HAND.x + knot.x) / 2 + 14} ${(HAND.y + knot.y) / 2 + slack} ${knot.x} ${knot.y}`);
  };

  gsap.set(kite, { svgOrigin: "0 0", x: 700, y: 440, rotation: 58, scale: 0.35 });
  gsap.set(lids, { transformOrigin: "50% 50%" });
  gsap.set(mouth, { transformOrigin: "50% 0%", scaleY: 0.35 });
  gsap.set(bow, { transformOrigin: "50% 50%" });
  gsap.set(hello, { transformOrigin: "0% 100%", scale: 0, autoAlpha: 0 });
  gsap.set(clouds, { autoAlpha: 0, x: 60 });
  gsap.set(gusts, { strokeDasharray: 200, strokeDashoffset: 200 });

  const blink = () => gsap.timeline().to(lids, { scaleY: 0.08, duration: 0.07, ease: "power2.in" }).to(lids, { scaleY: 1, duration: 0.12, ease: "power2.out" });

  const arrive = gsap.timeline({ defaults: { ease: "power2.out" } })
    .to(clouds, { autoAlpha: 1, x: 0, duration: 1.4, stagger: 0.15 }, 0)
    .to(gusts, { strokeDashoffset: -200, duration: 1.1, stagger: 0.18, ease: "power1.inOut" }, 0.15)
    // Up and across, past the resting place, then back to it.
    .to(kite, { x: 452, duration: 0.9, ease: "sine.out" }, 0.1)
    .to(kite, { y: 96, duration: 0.9, ease: "sine.inOut" }, 0.1)
    .to(kite, { rotation: -26, scale: 0.8, duration: 0.9, ease: "sine.inOut" }, 0.1)
    .to(kite, { x: 262, duration: 0.75, ease: "sine.inOut" }, 1)
    .to(kite, { y: 196, scale: 1.04, duration: 0.75, ease: "sine.inOut" }, 1)
    .to(kite, { rotation: 20, duration: 0.75, ease: "sine.inOut" }, 1)
    .to(kite, { x: REST.x, y: REST.y, rotation: 8, scale: 1, duration: 1.1, ease: "elastic.out(1, 0.55)" }, 1.75)
    .to(bow, { keyframes: { rotation: [0, 34, -30, 22, -12, 0] }, duration: 2.6, ease: "none" }, 0.2)
    .add(blink(), 2.25)
    .add(blink(), 2.5)
    .to(mouth, { scaleY: 1, duration: 0.4, ease: "back.out(2.5)" }, 2.55)
    .to(hello, { scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(1.8)" }, 2.7);

  // Starts and ends in the same pose, so it can go around forever.
  const idle = gsap.timeline({ defaults: { ease: "sine.inOut" } })
    .to(kite, { keyframes: { rotation: [8, 13, 8, 2, 8] }, duration: IDLE, ease: "none" }, 0)
    .to(kite, { keyframes: { y: [REST.y, REST.y - 12, REST.y, REST.y + 8, REST.y] }, duration: IDLE, ease: "none" }, 0)
    .to(bow, { keyframes: { rotation: [0, -14, 10, -8, 0] }, duration: IDLE, ease: "none" }, 0)
    .to(clouds, { keyframes: { x: [0, -10, 0] }, duration: IDLE, ease: "none" }, 0)
    .add(blink(), 1.8)
    .add(blink(), 4.6)
    .add(blink(), 4.85);

  return gsap.timeline({ paused: true, onUpdate: tie }).add(arrive).addLabel("idle").add(idle.repeat(-1));
}
