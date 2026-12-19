# Home hero film: work log

What was tried on the v2 home page hero (the money tree to sapling film), what went wrong, and what is in place now. Newest work at the bottom.

## What we tried before (Dec 18–19, 2026)

| Attempt | What went wrong |
|---|---|
| Scroll-scrubbed film: 160 Blender frames as WebP images, scroll position picks the frame | Choppy: the camera moves a lot per frame in the middle of the shot. |
| Blend two neighbouring frames | Visible double image ("ghosting"). |
| Smooth-scroll library (Lenis) on top of the film's own easing | Double smoothing, the film trailed the scroll. Removed. |
| AI in-between frames (RIFE), then fake motion blur from them | The rupee note vanished in some frames; blur looked smeared. Dropped. |
| Re-render: 480 frames (RunPod) as WebP | Still choppy on the site. Real cause found: frames weren't decoded in time while scrolling. Fixed by decoding further ahead. |
| Blending again (asked for in a spec) | Double image whenever the scroll stopped between frames. Removed for good. |
| Light rays / haze layer over the film | Milky patch over the dark ground. Removed. |
| Scroll steps: first scroll plays the film by itself, next scroll shows the right text | Worked, but going back up felt wrong. |
| Two stacked screens (tree, then sapling); the film plays between them | Right-side text played twice from the second pass (a GSAP timeline kept running after being reset). Fixed. Still felt glitchy: the page jumped to the sapling screen in plain view, and hand-made scroll detection. |

**Lesson:** once the film plays by itself at a fixed speed, it is just a video. The frame-by-frame image player (45 MB of WebP, decoding and memory juggling) was the wrong tool for that.

## Dec 19, 2026: switch to a real video

### Plan
1. Encode a web video (H.264, best quality) from the 480 Blender PNG frames. Take the two still pictures from that same video so the colours match exactly. Delete the 45 MB of WebP frames and the frame player.
2. The page stays two plain screens: tree with headline, sapling with text. Scrolling back up is ordinary scrolling.
3. First scroll at the top: a full-screen video layer fades in over the tree (same picture, so only the headline and navbar fade away) and plays. Underneath, out of sight, the page moves to the sapling screen. When the video ends the layer fades away over the identical sapling picture, and "grew from a sapling someone nurtured." fades in.
4. Next scroll: the right-side text comes in. The scroll after that carries on down the page.
5. Scrolling up during the video: it stops, the page goes back to the top, and the layer disappears at once (tree screen, navbar back).
6. Scroll detection: GSAP Observer (already installed) instead of hand-made wheel/touch code. One swipe = one step: after a step, nothing else happens until that swipe has ended.
7. Polish: no rubber-band bounce at the top, heading font loads early, and if the video isn't ready when someone scrolls, wait up to 3 seconds, then go straight to the sapling screen instead of stuttering.
8. Phones and reduced motion: the two still pictures, no video (unchanged).

Not decided yet, so not done: smooth scrolling (Lenis), and whether a second scroll should skip the 8-second film. The film plays its full 8 seconds and scrolling down during it is ignored, as decided earlier.

### Log
**1. Tools.** Installed ffmpeg 9.1 (free video tool) with winget (`Gyan.FFmpeg`). New terminals can run `ffmpeg`; otherwise it's in `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_…\ffmpeg-9.1-full_build\bin`.

**2. Source check.** `D:\Blender\MarketsVerse 480 smooth preview.mp4` is H.264, 1920×1080, 480 frames at 60 fps, 8 s, 17.1 MB, no sound. It has no colour labels, which can make a video look slightly different from images, so the web video is encoded fresh from the PNGs (`D:\Blender\frames_480\frames`) instead.

**3. Quality test.** H.264 from the PNGs at three quality settings, scored against the originals (SSIM, 1.0 = identical):

| Setting (lower = better) | Size | Score |
|---|---|---|
| 12 | 45.8 MB | 0.990 |
| 16 | 26.7 MB | 0.986 |
| 20 | 15.8 MB | 0.979 (about the preview's quality) |

Side by side on leafy detail, 12 and 16 look the same as the originals; 20 is a touch softer. Chose **16**: it looks identical to 12 at 60% of the size, so it's downloaded before the first scroll more often. To go higher, change `QUALITY` in `scripts/build-film.mjs` to 12 and rebuild.

**4. Built the film** (`node scripts/build-film.mjs`, 33 s):
- `public/film/hero.mp4`: 25.5 MB, H.264 High, 60 fps, a full picture every second.
- Colour labels: standard web video colours (BT.709), with the brightness curve labelled as sRGB so browsers show it with the same colours as the page's images.
- `public/film/start.webp` (0.3 MB) and `public/film/end.webp` (0.1 MB): the first and last frames, taken from the finished video so the colours match.

If the switch between video and still picture ever shows a colour change, the colour labels are the first thing to check.

**5. Page changes** (`src/pages/index.astro`):
- The stills now come from `public/film/`. The canvas frame player is gone.
- New full-screen video layer (`data-film-layer`), above the navbar, hidden until the film plays.
- New script: steps idle → starting → playing → landed, as in the plan.
  - The video downloads in full after the page loads (so it can't stall halfway).
  - On the first scroll it waits up to 3 s for the video, else goes straight to the sapling screen. A failed download is retried next time.
- GSAP Observer handles wheel, trackpad and touch. It's switched on only where a scroll means a step, holds the page still while on, and counts one swipe as one step (it waits until the swipe has stopped for 0.25 s). The keyboard (arrows, Page Up/Down, Space, Home, Escape) is handled separately.
- The page bounce at the top is turned off.
- `src/layouts/Base.astro`: the heading font (Fraunces) is preloaded.

**6. Removed:** `public/frames/` (47 MB of WebP frames), `src/lib/frame-film.js`, `scripts/build-frames.mjs`.

**7. Checks done:** the dev server compiles the page and script, the production build passes, and the font preload and the styles point at the same font file. **Not yet tried in a browser.**

**8. Watch for:**
- A small colour shift when the video fades out over the sapling picture (see step 4).
- Trackpad behaviour on Windows: one swipe should be exactly one step.
- On slow connections the 25.5 MB video may not be ready within 3 s, and then the first scroll skips straight to the sapling screen.
- Leftovers from the older hero, untouched: `public/tree/` and `src/lib/money-tree.js`.
