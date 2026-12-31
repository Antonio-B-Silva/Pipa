import "@antoniobsilva/brand/fonts/fonts.css";
import { type ReactNode, useEffect, useState } from "react";
import { Composition, continueRender, delayRender } from "remotion";
import { Guide, GUIDE_SECONDS } from "./Guide";

const FPS = 30;

export const Root = () => (
  <Composition id="first-access" component={FirstAccess} width={1280} height={800} fps={FPS} durationInFrames={Math.round(GUIDE_SECONDS * FPS)} />
);

const FirstAccess = () => <Fonts><Guide /></Fonts>;

/** No frame is taken before the Design System's fonts are in. */
function Fonts({ children }: { children: ReactNode }) {
  const [wait] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(["500 1em 'Space Grotesk'", "400 1em 'IBM Plex Sans'", "600 1em 'IBM Plex Sans'"].map((f) => document.fonts.load(f))).finally(() => continueRender(wait));
  }, [wait]);
  return <div style={{ position: "absolute", inset: 0, ["--as-font-display" as string]: "Space Grotesk" }}>{children}</div>;
}
