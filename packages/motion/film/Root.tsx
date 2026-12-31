import "@antoniobsilva/brand/fonts/fonts.css";
import { type ReactNode, useEffect, useState } from "react";
import { AbsoluteFill, Composition, continueRender, delayRender } from "remotion";
import { IDLE } from "../src/flight";
import { Flight } from "./Flight";
import { Guide, GUIDE_SECONDS } from "./Guide";

const FPS = 30;
const ARRIVAL = 3.2;

export const Root = () => (
  <>
    <Composition id="welcome" component={Hello} width={640} height={400} fps={FPS} durationInFrames={(ARRIVAL + IDLE) * FPS} />
    <Composition id="first-access" component={FirstAccess} width={1280} height={800} fps={FPS} durationInFrames={Math.round(GUIDE_SECONDS * FPS)} />
  </>
);

const Hello = () => <Fonts><AbsoluteFill style={{ backgroundColor: "#FBF8F2" }}><Flight width={640} height={400} /></AbsoluteFill></Fonts>;
const FirstAccess = () => <Fonts><Guide /></Fonts>;

/** No frame is taken before the Design System's fonts are in. */
function Fonts({ children }: { children: ReactNode }) {
  const [wait] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(["500 1em 'Space Grotesk'", "400 1em 'IBM Plex Sans'", "600 1em 'IBM Plex Sans'"].map((f) => document.fonts.load(f))).finally(() => continueRender(wait));
  }, [wait]);
  return <div style={{ position: "absolute", inset: 0, ["--as-font-display" as string]: "Space Grotesk" }}>{children}</div>;
}
