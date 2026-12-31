import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { welcome } from "../src/flight";
import { Scene } from "../src/Welcome";

/** The app's own timeline, placed at each frame's time instead of played. */
export function Flight({ width, height }: { width: number; height: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = useRef<SVGSVGElement>(null);
  const flight = useRef<gsap.core.Timeline>(null);
  useLayoutEffect(() => {
    flight.current ??= welcome(scene.current!);
    flight.current.seek(frame / fps, false);
  }, [frame, fps]);
  return <div style={{ width, height }}><Scene ref={scene} dark={false} /></div>;
}
