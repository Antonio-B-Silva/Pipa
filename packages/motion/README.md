# @pipa/motion

Rabiola's scenes. `src/flight.ts` is one GSAP timeline, born paused. The app plays it live, in the theme and motion preference of whoever is using it. Remotion seeks the same timeline frame by frame to film `docs/media/welcome.gif`, so the two never drift apart.

| Command | What it does |
| --- | --- |
| `npm run studio -w @pipa/motion` | Opens the scene in Remotion Studio |
| `npm run film -w @pipa/motion` | Films the GIF of the README again |
| `npm run film:guide -w @pipa/motion` | Films the first access as a video |
| `npm run film:guide:gif -w @pipa/motion` | The same first access, as a GIF |

The first access is in `film/steps.ts`: captions, times and where the cursor clicks. Its screens, in `film/guide/`, are 960x720 captures of the app with a simulated TV. When a screen of the first steps changes, take its capture again and film.

Remotion downloads its own browser the first time. To use an installed one, add `-- --browser-executable=PATH --chrome-mode=chrome-for-testing`.
