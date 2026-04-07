// scripts/generate.js
// Runs inside GitHub Actions: captures frames with Playwright, encodes with FFmpeg

const { chromium } = require("playwright");
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const URL = process.env.TARGET_URL;
const DURATION = parseInt(process.env.DURATION || "30");
const JOB_ID = process.env.JOB_ID || Date.now().toString();
const FPS = 8;
const FRAMES_DIR = path.join("/tmp", `frames_${JOB_ID}`);
const OUTPUT_DIR = path.join(process.cwd(), "output");

const PROFILES = {
  whatsapp: { w: 1280, h: 720, bitrate: "2500k" },
  instagram: { w: 1080, h: 1920, bitrate: "3500k" },
  tiktok: { w: 1080, h: 1920, bitrate: "3000k" },
};

async function capture() {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
  });

  const page = await context.newPage();

  // Inject animated cursor overlay
  await page.addInitScript(() => {
    const el = document.createElement("div");
    el.style.cssText = `
      position:fixed;width:22px;height:22px;border-radius:50%;
      background:rgba(220,50,50,0.85);pointer-events:none;z-index:2147483647;
      transform:translate(-50%,-50%);transition:left .08s,top .08s;
      box-shadow:0 0 0 4px rgba(220,50,50,0.25);`;
    document.body.appendChild(el);
    let cx = 640,
      cy = 360;
    el.style.left = cx + "px";
    el.style.top = cy + "px";
    window.__moveCursor = (x, y) => {
      cx = x;
      cy = y;
      el.style.left = x + "px";
      el.style.top = y + "px";
    };
  });

  console.log(`[capture] Loading ${URL}...`);
  try {
    await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);
  } catch (e) {
    console.log("[capture] Timeout loading page, continuing with what we have");
  }

  let frame = 0;
  const totalFrames = DURATION * FPS;
  const frameMs = 1000 / FPS;

  const snap = async () => {
    await page.screenshot({
      path: path.join(FRAMES_DIR, `f${String(frame++).padStart(6, "0")}.png`),
      type: "png",
    });
  };

  // Phase 1: initial load (20% of frames)
  const phase1 = Math.floor(totalFrames * 0.2);
  for (let i = 0; i < phase1; i++) {
    await snap();
    await page.waitForTimeout(frameMs);
  }

  // Phase 2: scroll down slowly (40%)
  const phase2 = Math.floor(totalFrames * 0.4);
  const pageH = await page.evaluate(() => document.body.scrollHeight);
  for (let i = 0; i < phase2; i++) {
    const scrollY = Math.floor((i / phase2) * Math.min(pageH, 3000));
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), scrollY);
    await page.evaluate((y) => window.__moveCursor && window.__moveCursor(640 + Math.sin(y / 200) * 80, 360), scrollY);
    await snap();
    await page.waitForTimeout(frameMs);
  }

  // Phase 3: interact with clickable elements (40%)
  const phase3 = Math.floor(totalFrames * 0.4);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);

  const clickables = await page.$$eval(
    "nav a, button, [role='button'], header a, .nav a",
    (els) =>
      els
        .slice(0, 4)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
        })
        .filter(Boolean)
  );

  const framesPerEl = Math.floor(phase3 / Math.max(clickables.length, 1));

  for (const pos of clickables) {
    // Move cursor to element
    for (let step = 0; step < 6; step++) {
      await page.evaluate(
        ({ x, y }) => window.__moveCursor && window.__moveCursor(x, y),
        pos
      );
      await snap();
      await page.waitForTimeout(frameMs);
    }
    // Hover pause
    for (let i = 0; i < Math.max(framesPerEl - 10, 4); i++) {
      await snap();
      await page.waitForTimeout(frameMs);
    }
  }

  // Fill remaining frames
  while (frame < totalFrames) {
    await snap();
    await page.waitForTimeout(frameMs);
  }

  await browser.close();
  console.log(`[capture] Done — ${frame} frames in ${FRAMES_DIR}`);
}

function encode(platform, profile) {
  const outFile = path.join(OUTPUT_DIR, `demo_${platform}_${JOB_ID}.mp4`);
  const scale = `scale=${profile.w}:${profile.h}:force_original_aspect_ratio=decrease,pad=${profile.w}:${profile.h}:(ow-iw)/2:(oh-ih)/2:black`;

  const cmd = [
    "ffmpeg -y",
    `-framerate ${FPS}`,
    `-i "${path.join(FRAMES_DIR, "f%06d.png")}"`,
    `-vf "${scale}"`,
    `-c:v libx264`,
    `-preset fast`,
    `-crf 23`,
    `-pix_fmt yuv420p`,
    `-movflags +faststart`,
    `-b:v ${profile.bitrate}`,
    `-an`,
    `"${outFile}"`,
  ].join(" ");

  console.log(`[encode] ${platform} → ${outFile}`);
  execSync(cmd, { stdio: "inherit" });
  console.log(`[encode] ${platform} done`);
}

(async () => {
  try {
    await capture();
    for (const [platform, profile] of Object.entries(PROFILES)) {
      encode(platform, profile);
    }
    console.log("[done] All videos generated successfully");
  } catch (err) {
    console.error("[error]", err);
    process.exit(1);
  }
})();
