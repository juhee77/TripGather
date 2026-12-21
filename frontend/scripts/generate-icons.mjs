/**
 * public/icon.svg 하나에서 PWA 아이콘 PNG 들을 만든다.
 *
 *   node scripts/generate-icons.mjs
 *
 * 별도 이미지 라이브러리를 붙이지 않으려고 이미 설치된 puppeteer 로 렌더링한다.
 * 아이콘 모양을 바꿀 때는 public/icon.svg 만 고치고 이 스크립트를 다시 돌리면 된다.
 */
import puppeteer from 'puppeteer';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const svg = readFileSync(path.join(publicDir, 'icon.svg'), 'utf8');

// [크기, 파일명, 여백비율] — maskable 아이콘은 내용이 안전영역(80%) 안에 들어가야
// 안드로이드가 원형으로 잘라도 핀이 잘리지 않는다.
const targets = [
  [192, 'pwa-192.png', 0],
  [512, 'pwa-512.png', 0],
  [512, 'pwa-maskable-512.png', 0.12],
  [180, 'apple-touch-icon.png', 0],
];

const browser = await puppeteer.launch();
try {
  for (const [size, name, pad] of targets) {
    const page = await browser.newPage();
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    const inner = Math.round(size * (1 - pad * 2));
    const offset = Math.round(size * pad);
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:#FF5C00">
         <div style="width:${size}px;height:${size}px;position:relative;overflow:hidden">
           <div style="position:absolute;left:${offset}px;top:${offset}px;width:${inner}px;height:${inner}px">${svg}</div>
         </div>
       </body></html>`
    );
    writeFileSync(path.join(publicDir, name), await page.screenshot());
    await page.close();
    console.log(`생성: public/${name} (${size}x${size})`);
  }
} finally {
  await browser.close();
}
