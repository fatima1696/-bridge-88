import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FRAMES_DIR = path.resolve("frames");
const OUTPUT_DIR = path.resolve("output");
const OUTPUT_MP4 = path.join(OUTPUT_DIR, "millennium-bridge.mp4");
const PORT = 4173;

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: "inherit" });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

async function main() {
  const preview = spawn("npx", ["vite", "preview", "--port", String(PORT)], {
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 1500));

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });

  try {
    page.on("console", (m) => { if (m.type() === "error") console.error("[page]", m.text()); });
    await page.goto(`http://localhost:${PORT}/?render=1`, { waitUntil: "networkidle" });
    // wait until the sky, models and characters are loaded
    await page.waitForFunction(() => window.__VIDEO_READY__ === true || window.__VIDEO_ERROR__, null, { timeout: 180000 });
    const loadError = await page.evaluate(() => window.__VIDEO_ERROR__);
    if (loadError) throw new Error("Scene failed to load: " + loadError);
    const { duration, fps } = await page.evaluate(() => ({
      duration: window.__VIDEO_TIMELINE__.duration,
      fps: window.__VIDEO_TIMELINE__.fps,
    }));

    const totalFrames = Math.round(duration * fps);
    console.log(`Rendering ${totalFrames} frames at ${fps} fps...`);

    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      await page.evaluate((time) => window.__VIDEO_TIMELINE__.seek(time), t);
      const framePath = path.join(FRAMES_DIR, `frame_${String(i).padStart(5, "0")}.png`);
      await page.locator("#stage").screenshot({ path: framePath });
    }

    await run("ffmpeg", [
      "-y",
      "-framerate",
      String(fps),
      "-i",
      path.join(FRAMES_DIR, "frame_%05d.png"),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "18",
      "-movflags",
      "+faststart",
      OUTPUT_MP4,
    ]);

    console.log(`Video saved to ${OUTPUT_MP4}`);
  } finally {
    await browser.close();
    preview.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
