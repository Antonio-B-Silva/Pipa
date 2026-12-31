import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { flight } from "../src/flight";
import { Scene } from "../src/Welcome";

/** The app's own scene, given each frame's time instead of the clock. */
export function Flight({ width, height }: { width: number; height: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => flight(scene.current!)(frame / fps), [frame, fps]);
  return <div style={{ width, height }}><Scene ref={scene} dark={false} /></div>;
}
