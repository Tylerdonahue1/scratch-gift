import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

mkdirSync("public/mock", { recursive: true });

const foil = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560">
  <defs>
    <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF5A36"/>
      <stop offset="0.4" stop-color="#FFC27A"/>
      <stop offset="0.7" stop-color="#F5EEE3"/>
      <stop offset="1" stop-color="#16131C"/>
    </linearGradient>
  </defs>
  <rect width="400" height="560" rx="36" fill="url(#foil)"/>
</svg>`;
writeFileSync("public/mock/foil.svg", foil);

function ffmpeg(args) {
  const result = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (result.status !== 0) throw new Error("ffmpeg failed");
}

ffmpeg(["-y", "-f", "lavfi", "-i", "color=c=0x16131C:s=64x64:d=1", "-pix_fmt", "yuv420p", "public/mock/clip.mp4"]);
ffmpeg(["-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-q:a", "9", "public/mock/tone.mp3"]);
ffmpeg(["-y", "-f", "lavfi", "-i", "color=c=0xFF5A36:s=1200x630:d=1", "-frames:v", "1", "public/mock/og.png"]);

console.log("Wrote public/mock placeholders. The og image has no text.");
