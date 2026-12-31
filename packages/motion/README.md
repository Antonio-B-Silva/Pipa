# @pipa/motion

Rabiola's scenes. `src/ModeScene.tsx` and `src/LookScene.tsx` are the still pictures of the first steps, and `src/Kite.tsx` is Rabiola in all of them. `src/flight.ts` draws the whole scene from the time alone, with easing by [Motion](https://motion.dev). The app gives it the clock, in the theme and motion preference of whoever is using it. Remotion gives it each frame in the opening of `docs/media/first-access.mp4`, so the two never drift apart.

| Command | What it does |
| --- | --- |
| `npm run studio -w @pipa/motion` | Opens the film in Remotion Studio |
| `npm run film -w @pipa/motion` | Films the first access as a video |
| `npm run film:gif -w @pipa/motion` | The same first access, as a GIF |

The first access is in `film/steps.ts`: captions, times and where the cursor clicks. Its screens, in `film/guide/`, are 960x720 captures of the app with a simulated TV. When a screen of the first steps changes, take its capture again and film.

Remotion downloads its own browser the first time. To use an installed one, add `-- --browser-executable=PATH --chrome-mode=chrome-for-testing`.
