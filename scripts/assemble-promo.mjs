import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import ffmpegPath from "ffmpeg-static";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const promoDir = path.join(root, "promo");
const ffmpeg = ffmpegPath;

const cards = {
  es: {
    openTitle: "Vamos Karaoke",
    openSub: "Canta con tus amigos",
    midTitle: "Comparte el código",
    midSub: "Copia el código o envíalo por WhatsApp",
    endTitle: "vamoskaraoke.com",
    endSub: "Organiza la fila. Todos cantan.",
  },
  en: {
    openTitle: "Vamos Karaoke",
    openSub: "Sing with your friends",
    midTitle: "Share the code",
    midSub: "Copy it or send it on WhatsApp",
    endTitle: "vamoskaraoke.com",
    endSub: "Run the queue. Everyone sings.",
  },
};

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { stdio: "inherit" });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}`));
    });
  });
}

async function makeCard(browser, locale, name, title, subtitle, seconds) {
  const videoDir = path.join(promoDir, `card-${locale}-${name}`);
  await mkdir(videoDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    recordVideo: { dir: videoDir, size: { width: 1080, height: 1920 } },
  });
  const page = await context.newPage();
  await page.setContent(`<!doctype html>
    <html>
      <body style="margin:0;width:1080px;height:1920px;background:linear-gradient(160deg,#ff4d8d 0%,#7c3aed 52%,#0ea5e9 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:'Segoe UI',sans-serif;text-align:center;padding:80px;box-sizing:border-box;">
        <div style="font-size:92px;font-weight:800;line-height:1.1;">${title}</div>
        <div style="margin-top:28px;font-size:42px;font-weight:600;max-width:860px;line-height:1.3;">${subtitle}</div>
      </body>
    </html>`);
  await page.waitForTimeout(seconds * 1000);
  await context.close();
  const webm = path.join(videoDir, "card.webm");
  const recorded = (await import("node:fs/promises")).readdir(videoDir);
  const files = (await recorded).filter((file) => file.endsWith(".webm"));
  const source = path.join(videoDir, files[0]);
  const mp4 = path.join(promoDir, `${locale}-${name}.mp4`);
  await run([
    "-y",
    "-i",
    source,
    "-vf",
    "fps=30,format=yuv420p",
    "-an",
    mp4,
  ]);
  return mp4;
}

async function scaleClip(input, output) {
  await run([
    "-y",
    "-i",
    input,
    "-vf",
    "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x7c3aed,fps=30,format=yuv420p",
    "-an",
    output,
  ]);
}

async function concat(files, output) {
  const list = path.join(promoDir, `${path.basename(output)}.txt`);
  await writeFile(
    list,
    files.map((file) => `file '${file.replaceAll("\\", "/")}'`).join("\n"),
  );
  await run([
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    output,
  ]);
}

await mkdir(promoDir, { recursive: true });
const browser = await chromium.launch();

for (const locale of ["es", "en"]) {
  const text = cards[locale];
  const open = await makeCard(browser, locale, "open", text.openTitle, text.openSub, 2.4);
  const mid = await makeCard(browser, locale, "mid", text.midTitle, text.midSub, 2.2);
  const end = await makeCard(browser, locale, "end", text.endTitle, text.endSub, 2.6);
  const host = path.join(promoDir, `${locale}-host.mp4`);
  const guest = path.join(promoDir, `${locale}-guest.mp4`);
  await scaleClip(path.join(promoDir, `${locale}-part-1.webm`), host);
  await scaleClip(path.join(promoDir, `${locale}-part-2.webm`), guest);
  await concat(
    [open, host, mid, guest, end],
    path.join(promoDir, `vamoskaraoke-promo-${locale}.mp4`),
  );
  console.log(`wrote vamoskaraoke-promo-${locale}.mp4`);
}

await browser.close();
