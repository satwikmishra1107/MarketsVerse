// Builds the home page film from the Blender PNG frames:
//   public/film/hero.mp4   the video (H.264, plays smoothly on every computer)
//   public/film/start.webp the first frame, the still picture on the top screen
//   public/film/end.webp   the last frame, the still picture on the sapling screen
// The stills are taken from the finished video (not the PNGs) so their colours match the video exactly.
//
// Needs ffmpeg. Run: node scripts/build-film.mjs [frames folder]
// (If ffmpeg isn't on PATH, set FFMPEG to its full path.)

import { spawnSync } from 'node:child_process';
import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const FRAMES = process.argv[2] ?? 'D:/Blender/frames_480/frames';
const OUTPUT = 'public/film';
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';

const FRAMES_PER_SECOND = 60;

// Lower = better quality and bigger file. 16 looks identical to the PNGs (12 was ~same, at 1.7x the size).
const QUALITY = 16;

const STILL_QUALITY = 90;

function ffmpeg(args) {
  const result = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (result.error) throw new Error('Could not run ffmpeg (' + FFMPEG + '): ' + result.error.message);
  if (result.status !== 0) throw new Error('ffmpeg failed');
}

function megabytes(bytes) {
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

// Only the PNG frames (skips things like .ipynb_checkpoints)
const frameCount = (await readdir(FRAMES)).filter((file) => file.endsWith('.png')).length;
if (frameCount === 0) throw new Error('No PNG frames found in ' + FRAMES);

await mkdir(OUTPUT, { recursive: true });
const video = path.join(OUTPUT, 'hero.mp4');

// Colours are converted and labelled the standard way for web video (BT.709), with the sRGB brightness
// curve label so browsers show it with the same colours as the page's images.
ffmpeg([
  '-framerate', String(FRAMES_PER_SECOND),
  '-i', path.join(FRAMES, 'f_%04d.png'),
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
  '-c:v', 'libx264',
  '-preset', 'veryslow',
  '-crf', String(QUALITY),
  '-profile:v', 'high',
  '-level', '4.2',
  '-g', String(FRAMES_PER_SECOND), // a full picture every second, so jumping back to the start is instant
  '-color_primaries', 'bt709',
  '-color_trc', 'iec61966-2-1',
  '-colorspace', 'bt709',
  '-color_range', 'tv',
  '-movflags', '+faststart',
  '-an',
  video,
]);
console.log(`Video: ${frameCount} frames, ${megabytes((await stat(video)).size)}`);

// Stills: first and last frame, decoded from the video itself
const temp = path.join(tmpdir(), 'marketsverse-film');
await mkdir(temp, { recursive: true });
const stills = [
  { name: 'start', select: 'eq(n\\,0)' },
  { name: 'end', select: `eq(n\\,${frameCount - 1})` },
];
for (const { name, select } of stills) {
  const png = path.join(temp, name + '.png');
  ffmpeg(['-i', video, '-vf', `select=${select},scale=in_color_matrix=bt709:in_range=tv,format=rgb24`, '-frames:v', '1', png]);
  const webp = path.join(OUTPUT, name + '.webp');
  await sharp(png).webp({ quality: STILL_QUALITY, effort: 6 }).toFile(webp);
  console.log(`${name}.webp: ${megabytes((await stat(webp)).size)}`);
}
await rm(temp, { recursive: true, force: true });
