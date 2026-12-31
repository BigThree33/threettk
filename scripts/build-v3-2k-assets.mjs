/**
 * V3 2K 高清资产流水线（统一输出 WebP 格式至 public/assets/v3/2k/）：
 *   node scripts/build-v3-2k-assets.mjs [输入目录，默认 assets-src/v3-2k]
 *
 * 输入（6 张 2K 母图，支持 .png / .jpg / .jpeg / .webp 任意扩展名）：
 *   01-room-night.*
 *   02-room-day.*
 *   03-samoyed-awake-night.*
 *   04-desk-night.*
 *   05-window-frame.*      （纯白中心镂空，自动精抠 RGBA 透明窗洞并去白边）
 *   06-curtain-left.*      （自动生成高清左帘 + 水平镜像派生右帘）
 * 以及原 1K 辅助参考：
 *   public/assets/v3/window-frame.webp  （窗洞范围锚定，保护窗帘高光不被误抠）
 *   assets-src/v3/room-depth.jpg        （生成 2K 深度图与窗玻璃遮罩）
 *
 * 输出（统一 14 张 WebP 至 public/assets/v3/2k/）：
 *   - room-night.webp / room-day.webp              (2688×1512)
 *   - room-night-awake.webp / room-day-awake.webp  (2688×1512)
 *   - desk-night.webp / desk-day.webp              (2688×1512)
 *   - room-depth.webp / window-mask.webp           (2688×1512)
 *   - window-frame.webp                            (2688×1512 RGBA)
 *   - curtain-left.webp / curtain-right.webp       (725×1050 RGBA)
 *   - foliage-left.webp / foliage-right.webp / foliage-monstera.webp (2× RGBA)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')),
  '..',
);
const IN_DIR = path.resolve(ROOT, process.argv[2] ?? 'assets-src/v3-2k');
const V3_1K = path.join(ROOT, 'public/assets/v3');
const DEPTH_SRC = path.join(ROOT, 'assets-src/v3/room-depth.jpg');
const OUT = path.join(ROOT, 'public/assets/v3/2k');
fs.mkdirSync(OUT, { recursive: true });

const W = 2688;
const H = 1512;
const CURTAIN_W = 725; // 2.5x of 290x420 (exact 290:420 ratio, crisp even on 4K)
const CURTAIN_H = 1050;

function findInput(baseName) {
  for (const ext of ['.png', '.webp', '.jpeg', '.jpg']) {
    const candidate = path.join(IN_DIR, `${baseName}${ext}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Missing 2K input file for "${baseName}" in ${IN_DIR}`);
}

function smoothstep(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

async function loadRgb2k(filePath) {
  return sharp(filePath)
    .resize(W, H, { kernel: 'lanczos3', fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer();
}

async function buildWindowFrame2k(srcPath) {
  // 1. 读取 2K 白底窗框图
  const rgb = await loadRgb2k(srcPath);

  // 2. 读取原 1K 透明窗框 Alpha，作为窗洞保护锚点（防止外围浅米色窗帘或高光被误抠）
  const refRgba = await sharp(path.join(V3_1K, 'window-frame.webp'))
    .ensureAlpha()
    .resize(W, H, { kernel: 'lanczos3', fit: 'fill' })
    .raw()
    .toBuffer();

  // 生成「透明窗洞近邻区」软遮罩：把 1K 透明区向外膨胀约 14px，只在此区域内执行白底精抠
  const holeSeed = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) {
    holeSeed[i] = refRgba[i * 4 + 3] < 245 ? 255 : 0;
  }
  const nearHole = await sharp(holeSeed, { raw: { width: W, height: H, channels: 1 } })
    .blur(7.5)
    .extractChannel(0)
    .raw()
    .toBuffer();
  if (nearHole.length !== W * H) {
    throw new Error(`Unexpected nearHole buffer length: ${nearHole.length} !== ${W * H}`);
  }

  const alphaF = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = rgb[i * 3];
    const g = rgb[i * 3 + 1];
    const b = rgb[i * 3 + 2];
    const refA = refRgba[i * 4 + 3] / 255;
    const holeZone = nearHole[i] / 255;

    let alpha = 1;
    if (holeZone > 0.015) {
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

      // 白底色键：覆盖 JPEG 边缘浅灰过渡带（185..244），同时借饱和度保护绿萝叶与暖米色窗帘
      const whiteness = smoothstep(182, 242, minC) * (1 - smoothstep(0.06, 0.20, sat));
      const keyAlpha = 1 - whiteness;

      const zoneWeight = smoothstep(0.015, 0.12, holeZone);
      alpha = 1 - zoneWeight * (1 - keyAlpha);

      if (refA < 0.02 && minC > 195 && sat < 0.14) {
        alpha = 0;
      }
    }
    alphaF[i] = alpha;
  }

  // 1px 轻度收缩（min filter 混合）彻底剥离 JPEG 白底抗锯齿残留毛边
  const chokedAlpha = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const a0 = alphaF[i];
      if (a0 <= 0.01 || nearHole[i] < 4) {
        chokedAlpha[i] = a0;
        continue;
      }
      let minN = a0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = Math.min(H - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(W - 1, Math.max(0, x + dx));
          const an = alphaF[ny * W + nx];
          if (an < minN) minN = an;
        }
      }
      // 保留柔和抗锯齿同时收缩 ~0.75px 白边
      chokedAlpha[i] = minN < a0 ? Math.max(0, minN * 0.72 + a0 * 0.28 - 0.06) : a0;
    }
  }

  // 生成 RGBA 并对半透明边缘执行色彩去污（向邻近实心像素拉色，彻底消除白晕）
  const rgba = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let alpha = chokedAlpha[i];
      const di = i * 4;
      if (alpha <= 0.03) {
        rgba[di] = 0;
        rgba[di + 1] = 0;
        rgba[di + 2] = 0;
        rgba[di + 3] = 0;
        continue;
      }
      let fr = rgb[i * 3];
      let fg = rgb[i * 3 + 1];
      let fb = rgb[i * 3 + 2];

      if (alpha < 0.98) {
        // 先白底反预乘
        const denom = Math.max(alpha, 0.25);
        fr = Math.min(255, Math.max(0, (fr - (1 - alpha) * 255) / denom));
        fg = Math.min(255, Math.max(0, (fg - (1 - alpha) * 255) / denom));
        fb = Math.min(255, Math.max(0, (fb - (1 - alpha) * 255) / denom));

        // 再从周围 3px 内最实心的前景像素采样真实色相进行边缘去污
        let sr = 0, sg = 0, sb = 0, sw = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = Math.min(H - 1, Math.max(0, y + dy));
          for (let dx = -2; dx <= 2; dx++) {
            const nx = Math.min(W - 1, Math.max(0, x + dx));
            const ni = ny * W + nx;
            const na = chokedAlpha[ni];
            if (na > 0.94) {
              const w = na * na;
              sr += rgb[ni * 3] * w;
              sg += rgb[ni * 3 + 1] * w;
              sb += rgb[ni * 3 + 2] * w;
              sw += w;
            }
          }
        }
        if (sw > 0) {
          const mixAmt = 1 - smoothstep(0.35, 0.98, alpha);
          fr = fr * (1 - mixAmt) + (sr / sw) * mixAmt;
          fg = fg * (1 - mixAmt) + (sg / sw) * mixAmt;
          fb = fb * (1 - mixAmt) + (sb / sw) * mixAmt;
        }
      }

      rgba[di] = Math.min(255, Math.max(0, Math.round(fr)));
      rgba[di + 1] = Math.min(255, Math.max(0, Math.round(fg)));
      rgba[di + 2] = Math.min(255, Math.max(0, Math.round(fb)));
      rgba[di + 3] = Math.round(alpha * 255);
    }
  }

  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 95, effort: 5 })
    .toFile(path.join(OUT, 'window-frame.webp'));

  return rgba;
}

async function buildCurtains2k(srcPath) {
  const leftRgba = await sharp(srcPath)
    .resize(CURTAIN_W, CURTAIN_H, { kernel: 'lanczos3', fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // 还原与 1K 版一致的中央窗缝 2px 柔边过渡
  for (let y = 0; y < CURTAIN_H; y++) {
    const i1 = (y * CURTAIN_W + (CURTAIN_W - 2)) * 4;
    const i2 = (y * CURTAIN_W + (CURTAIN_W - 1)) * 4;
    leftRgba[i1 + 3] = 210;
    leftRgba[i2 + 3] = 115;
  }

  await sharp(leftRgba, { raw: { width: CURTAIN_W, height: CURTAIN_H, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 92, effort: 5 })
    .toFile(path.join(OUT, 'curtain-left.webp'));

  // 右帘由左帘水平镜像派生（保留中央暖光缝在左侧）
  await sharp(leftRgba, { raw: { width: CURTAIN_W, height: CURTAIN_H, channels: 4 } })
    .flop()
    .webp({ quality: 90, alphaQuality: 92, effort: 5 })
    .toFile(path.join(OUT, 'curtain-right.webp'));
}

async function main() {
  const nightSrc = findInput('01-room-night');
  const daySrc = findInput('02-room-day');
  const awakeSrc = findInput('03-samoyed-awake-night');
  const deskSrc = findInput('04-desk-night');
  const frameSrc = findInput('05-window-frame');
  const curtainSrc = findInput('06-curtain-left');

  console.log('Inputs resolved:', {
    nightSrc: path.basename(nightSrc),
    daySrc: path.basename(daySrc),
    awakeSrc: path.basename(awakeSrc),
    deskSrc: path.basename(deskSrc),
    frameSrc: path.basename(frameSrc),
    curtainSrc: path.basename(curtainSrc),
  });

  // 1. 深夜与清晨 2K 主图
  const night = await loadRgb2k(nightSrc);
  const day = await loadRgb2k(daySrc);
  const awake = await loadRgb2k(awakeSrc);

  await sharp(night, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'room-night.webp'));
  await sharp(day, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'room-day.webp'));

  // 2. 萨摩耶醒来态（2× 精准羽化椭圆替换，其余区域与 2K 原画 100% 一致）
  const cx = 322 * 2;
  const cy = 636 * 2;
  const rx = 150 * 2;
  const ry = 104 * 2;
  const mask = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      mask[y * W + x] = 1 - smoothstep(0.72, 1.0, d);
    }
  }
  const blurNight = await sharp(night, { raw: { width: W, height: H, channels: 3 } }).blur(22).raw().toBuffer();
  const blurDay = await sharp(day, { raw: { width: W, height: H, channels: 3 } }).blur(22).raw().toBuffer();

  const nightAwake = Buffer.alloc(W * H * 3);
  const dayAwake = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const m = mask[i];
    const k = i * 3;
    if (m <= 0) {
      nightAwake[k] = night[k];
      nightAwake[k + 1] = night[k + 1];
      nightAwake[k + 2] = night[k + 2];
      dayAwake[k] = day[k];
      dayAwake[k + 1] = day[k + 1];
      dayAwake[k + 2] = day[k + 2];
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const idx = k + c;
      nightAwake[idx] = Math.round(night[idx] * (1 - m) + awake[idx] * m);
      const ratio = (blurDay[idx] + 4) / (blurNight[idx] + 4);
      const relit = Math.min(255, awake[idx] * Math.min(2.6, Math.max(0.4, ratio)));
      dayAwake[idx] = Math.round(day[idx] * (1 - m) + relit * m);
    }
  }
  await sharp(nightAwake, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'room-night-awake.webp'));
  await sharp(dayAwake, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'room-day-awake.webp'));

  // 局部 2K 萨摩耶清醒补丁（616×432，UV 对应 [168..476, 528..744] / [1344, 756]），WebGL 仅采样该区域，省 ~1MB 流量
  const patchRect = { left: 336, top: 1056, width: 616, height: 432 };
  await sharp(nightAwake, { raw: { width: W, height: H, channels: 3 } })
    .extract(patchRect)
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'samoyed-night-awake.webp'));
  await sharp(dayAwake, { raw: { width: W, height: H, channels: 3 } })
    .extract(patchRect)
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'samoyed-day-awake.webp'));

  // 3. 2K 深度图与窗玻璃遮罩（从原深度图平滑 2× 派生，保持与 2K 原画四格玻璃严丝合缝）
  const depth = await sharp(DEPTH_SRC)
    .resize(W, H, { kernel: 'lanczos3', fit: 'fill' })
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer();
  const win = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const inBox = x > 1044 * 2 && x < 1252 * 2 && y > 100 * 2 && y < 446 * 2;
      win[i] = inBox ? Math.round(255 * (1 - smoothstep(26, 60, depth[i]))) : 0;
    }
  }
  await sharp(win, { raw: { width: W, height: H, channels: 1 } })
    .blur(1.2)
    .webp({ quality: 95, effort: 5 })
    .toFile(path.join(OUT, 'window-mask.webp'));
  await sharp(depth, { raw: { width: W, height: H, channels: 1 } })
    .blur(4.2)
    .webp({ quality: 92, effort: 5 })
    .toFile(path.join(OUT, 'room-depth.webp'));

  // 4. 2K 书桌特写（夜 + 清晨像素对齐重打光版）
  const deskNightRaw = await loadRgb2k(deskSrc);
  await sharp(deskNightRaw, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'desk-night.webp'));

  const deskDay = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const nx = x / W;
      const ny = y / H;
      const r = deskNightRaw[i];
      const g = deskNightRaw[i + 1];
      const b = deskNightRaw[i + 2];
      const lampDist = Math.hypot((nx - 0.19) * 1.4, (ny - 0.37) * 1.2);
      const lampSuppress = 1 - smoothstep(0.08, 0.34, lampDist);
      const sunBoost = smoothstep(0.15, 0.95, nx) * (1 - smoothstep(0.55, 1.0, ny) * 0.45);
      let nr = r * (1.07 + sunBoost * 0.14 - lampSuppress * 0.11) + 10;
      let ng = g * (1.13 + sunBoost * 0.15 - lampSuppress * 0.06) + 14;
      let nb = b * (1.26 + sunBoost * 0.16 + lampSuppress * 0.04) + 18;
      const inScreen = nx > 0.31 && nx < 0.69 && ny > 0.24 && ny < 0.59;
      if (inScreen) {
        nr = r * 1.04 + 6;
        ng = g * 1.05 + 8;
        nb = b * 1.08 + 10;
      }
      deskDay[i] = Math.min(255, Math.max(0, Math.round(nr)));
      deskDay[i + 1] = Math.min(255, Math.max(0, Math.round(ng)));
      deskDay[i + 2] = Math.min(255, Math.max(0, Math.round(nb)));
    }
  }
  await sharp(deskDay, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(OUT, 'desk-day.webp'));

  // 5. 2K 透明窗框 + 2K 近景垂藤抠取
  const frameRgba = await buildWindowFrame2k(frameSrc);
  const keyed = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const r = frameRgba[i * 4];
      const g = frameRgba[i * 4 + 1];
      const b = frameRgba[i * 4 + 2];
      const a = frameRgba[i * 4 + 3];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const greenLead = g - Math.max(r * 1.04, b * 1.08);
      let alpha = smoothstep(5, 18, greenLead) * smoothstep(0.18, 0.34, sat);
      const edgeFadeX = Math.min(smoothstep(0, 48, x), smoothstep(0, 48, W - 1 - x));
      const edgeFadeY = Math.min(smoothstep(0, 48, y), smoothstep(0, 48, H - 1 - y));
      const inInnerHole = x > 560 && x < W - 560 && y > 260 && y < H - 320;
      if (inInnerHole && a > 40) {
        alpha = Math.max(alpha, smoothstep(6, 18, g - Math.max(r * 1.04, b * 1.05)) * smoothstep(0.16, 0.3, sat));
      }
      keyed[i * 4] = Math.round(r * 0.78);
      keyed[i * 4 + 1] = Math.round(g * 0.86);
      keyed[i * 4 + 2] = Math.round(b * 0.78);
      keyed[i * 4 + 3] = Math.round(alpha * a * (inInnerHole ? 1 : edgeFadeX * edgeFadeY));
    }
  }
  const keyedImg = () => sharp(keyed, { raw: { width: W, height: H, channels: 4 } });
  await keyedImg()
    .extract({ left: 260 * 2, top: 120 * 2, width: 320 * 2, height: 340 * 2 })
    .blur(1.8)
    .webp({ quality: 90, alphaQuality: 92, effort: 5 })
    .toFile(path.join(OUT, 'foliage-left.webp'));
  await keyedImg()
    .extract({ left: W - 560 * 2, top: 120 * 2, width: 320 * 2, height: 320 * 2 })
    .blur(1.8)
    .webp({ quality: 90, alphaQuality: 92, effort: 5 })
    .toFile(path.join(OUT, 'foliage-right.webp'));

  // 6. 2K 右下角近景龟背竹抠取
  const monX = 1150 * 2;
  const monY = 440 * 2;
  const monW = W - monX;
  const monH = H - monY;
  const monstera = Buffer.alloc(monW * monH * 4);
  for (let y = 0; y < monH; y++) {
    for (let x = 0; x < monW; x++) {
      const sx = monX + x;
      const sy = monY + y;
      const si = (sy * W + sx) * 3;
      const r = day[si];
      const g = day[si + 1];
      const b = day[si + 2];
      const greenLead = g - Math.max(r * 0.92, b * 1.05);
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const a = smoothstep(8, 24, greenLead) * smoothstep(0.18, 0.34, sat);
      const di = (y * monW + x) * 4;
      monstera[di] = Math.round(r * 0.72);
      monstera[di + 1] = Math.round(g * 0.8);
      monstera[di + 2] = Math.round(b * 0.72);
      monstera[di + 3] = Math.round(a * 235);
    }
  }
  await sharp(monstera, { raw: { width: monW, height: monH, channels: 4 } })
    .blur(2.8)
    .webp({ quality: 88, alphaQuality: 90, effort: 5 })
    .toFile(path.join(OUT, 'foliage-monstera.webp'));

  // 7. 2K 亚麻双窗帘（左帘 + 水平镜像右帘）
  await buildCurtains2k(curtainSrc);

  // 打印产物清单
  console.log('\nGenerated unified 2K WebP assets in', OUT);
  let totalBytes = 0;
  for (const f of fs.readdirSync(OUT).sort()) {
    const p = path.join(OUT, f);
    const stat = fs.statSync(p);
    const meta = await sharp(p).metadata();
    totalBytes += stat.size;
    console.log(
      ' ',
      f.padEnd(24),
      `${meta.width}x${meta.height}`.padEnd(11),
      meta.format.padEnd(5),
      `alpha:${String(meta.hasAlpha).padEnd(6)}`,
      `${(stat.size / 1024).toFixed(1)} KB`,
    );
  }
  console.log(`Total 2K WebP bundle size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
