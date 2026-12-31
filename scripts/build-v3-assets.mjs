/**
 * V3 资产流水线（一次性脚本）：
 *   node scripts/build-v3-assets.mjs <生成素材目录>
 *
 * 输入：public/assets/v2 原画 + 生成目录中的 room-depth.jpg / samoyed-awake-night.jpg / desk-night.jpg
 * 输出：public/assets/v3/*
 *  - room-night.webp / room-day.webp          原画（与 V2 同源，物理隔离一份）
 *  - room-night-awake.webp / room-day-awake.webp  仅萨摩耶区域被替换为「醒来抬头」状态
 *  - room-depth.webp                           深度图（白近黑远），用于 WebGL 逐像素视差
 *  - window-mask.webp                          窗玻璃遮罩（白=玻璃），用于窗外天空 / 雨滴折射
 *  - desk-night.webp                           书桌特写二级场景
 *  - foliage-*.webp                            近景虚化绿植（从原画藤蔓抠取）
 *  - curtain-*.webp / window-frame.webp        开场窗帘与窗框
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const GEN = process.argv[2];
if (!GEN) {
  console.error('usage: node scripts/build-v3-assets.mjs <gen-dir>');
  process.exit(1);
}
const V2 = path.join(ROOT, 'public/assets/v2');
const OUT = path.join(ROOT, 'public/assets/v3');
fs.mkdirSync(OUT, { recursive: true });

const W = 1344;
const H = 756;

async function raw(input, channels = 3) {
  const img = sharp(input).resize(W, H, { fit: 'fill' }).removeAlpha();
  const { data } = await (channels === 1 ? img.greyscale() : img).raw().toBuffer({ resolveWithObject: true });
  return data;
}

function smoothstep(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** 3x3 盒式模糊若干次（近似高斯），用于比值迁移的低频光照 */
function blurRGB(buf, passes = 6, radius = 6) {
  let src = Float32Array.from(buf);
  let dst = new Float32Array(src.length);
  for (let p = 0; p < passes; p++) {
    // 水平
    for (let y = 0; y < H; y++) {
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let x = -radius; x <= radius; x++) acc += src[(y * W + Math.min(W - 1, Math.max(0, x))) * 3 + c];
        for (let x = 0; x < W; x++) {
          dst[(y * W + x) * 3 + c] = acc / (radius * 2 + 1);
          const xo = Math.max(0, x - radius);
          const xi = Math.min(W - 1, x + radius + 1);
          acc += src[(y * W + xi) * 3 + c] - src[(y * W + xo) * 3 + c];
        }
      }
    }
    [src, dst] = [dst, src];
    // 垂直
    for (let x = 0; x < W; x++) {
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let y = -radius; y <= radius; y++) acc += src[(Math.min(H - 1, Math.max(0, y)) * W + x) * 3 + c];
        for (let y = 0; y < H; y++) {
          dst[(y * W + x) * 3 + c] = acc / (radius * 2 + 1);
          const yo = Math.max(0, y - radius);
          const yi = Math.min(H - 1, y + radius + 1);
          acc += src[(yi * W + x) * 3 + c] - src[(yo * W + x) * 3 + c];
        }
      }
    }
    [src, dst] = [dst, src];
  }
  return src;
}

async function main() {
  // 1. 原画、窗帘、窗框
  for (const name of ['room-night', 'room-day', 'window-frame', 'curtain-left', 'curtain-right']) {
    fs.copyFileSync(path.join(V2, `${name}.webp`), path.join(OUT, `${name}.webp`));
  }

  const night = await raw(path.join(V2, 'room-night.webp'));
  const day = await raw(path.join(V2, 'room-day.webp'));
  const awake = await raw(path.join(GEN, 'samoyed-awake-night.jpg'));

  // 2. 萨摩耶醒来态：只在狗所在的羽化椭圆内替换，其余像素与原画 100% 一致
  const cx = 322;
  const cy = 636;
  const rx = 150;
  const ry = 104;
  const mask = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      mask[y * W + x] = 1 - smoothstep(0.72, 1.0, d);
    }
  }
  const nightAwake = Buffer.alloc(W * H * 3);
  const dayAwake = Buffer.alloc(W * H * 3);
  const blurNight = blurRGB(night);
  const blurDay = blurRGB(day);
  for (let i = 0; i < W * H; i++) {
    const m = mask[i];
    for (let c = 0; c < 3; c++) {
      const k = i * 3 + c;
      nightAwake[k] = Math.round(night[k] * (1 - m) + awake[k] * m);
      // 白天：用「白天/夜晚」低频光照比值把夜间醒来态重打光
      const ratio = (blurDay[k] + 4) / (blurNight[k] + 4);
      const relit = Math.min(255, awake[k] * Math.min(2.6, Math.max(0.4, ratio)));
      dayAwake[k] = Math.round(day[k] * (1 - m) + relit * m);
    }
  }
  await sharp(nightAwake, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90 }).toFile(path.join(OUT, 'room-night-awake.webp'));
  await sharp(dayAwake, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90 }).toFile(path.join(OUT, 'room-day-awake.webp'));

  // 局部 1K 萨摩耶清醒补丁（308×216，与 2K 补丁 UV 完全对齐）
  const patchRect = { left: 168, top: 528, width: 308, height: 216 };
  await sharp(nightAwake, { raw: { width: W, height: H, channels: 3 } })
    .extract(patchRect)
    .webp({ quality: 88 })
    .toFile(path.join(OUT, 'samoyed-night-awake.webp'));
  await sharp(dayAwake, { raw: { width: W, height: H, channels: 3 } })
    .extract(patchRect)
    .webp({ quality: 88 })
    .toFile(path.join(OUT, 'samoyed-day-awake.webp'));

  // 3. 深度图 + 窗玻璃遮罩
  const depth = await raw(path.join(GEN, 'room-depth.jpg'), 1);
  const win = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const inBox = x > 1044 && x < 1252 && y > 100 && y < 446;
      win[i] = inBox ? Math.round(255 * (1 - smoothstep(26, 60, depth[i]))) : 0;
    }
  }
  await sharp(win, { raw: { width: W, height: H, channels: 1 } }).blur(0.6).webp({ quality: 95 }).toFile(path.join(OUT, 'window-mask.webp'));
  await sharp(depth, { raw: { width: W, height: H, channels: 1 } }).blur(2.2).webp({ quality: 92 }).toFile(path.join(OUT, 'room-depth.webp'));

  // 4. 书桌特写（夜 + 白天重打光版）
  const deskNightRaw = await raw(path.join(GEN, 'desk-night.jpg'));
  await sharp(deskNightRaw, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90 }).toFile(path.join(OUT, 'desk-night.webp'));

  // 白天书桌：右侧自然暖阳斜射 + 降低左侧台灯局部橙黄溢出 + 整体提亮清爽
  const deskDay = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const nx = x / W;
      const ny = y / H;
      const r = deskNightRaw[i];
      const g = deskNightRaw[i + 1];
      const b = deskNightRaw[i + 2];
      // 左侧台灯暖光区适当降温去橘，右侧加入自然日光
      const lampDist = Math.hypot((nx - 0.19) * 1.4, (ny - 0.37) * 1.2);
      const lampSuppress = 1 - smoothstep(0.08, 0.34, lampDist);
      const sunBoost = smoothstep(0.15, 0.95, nx) * (1 - smoothstep(0.55, 1.0, ny) * 0.45);
      // 日光整体提亮且蓝绿通道回补，还原清晨通透感
      let nr = r * (1.07 + sunBoost * 0.14 - lampSuppress * 0.11) + 10;
      let ng = g * (1.13 + sunBoost * 0.15 - lampSuppress * 0.06) + 14;
      let nb = b * (1.26 + sunBoost * 0.16 + lampSuppress * 0.04) + 18;
      // 保留屏幕高光不过曝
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
  await sharp(deskDay, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90 }).toFile(path.join(OUT, 'desk-day.webp'));

  // 5. 近景藤蔓（严格从窗框内侧高饱和手绘垂藤提取，避免墙角灰块噪点）
  const frame = await sharp(path.join(V2, 'window-frame.webp')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const fw = frame.info.width;
  const fh = frame.info.height;
  const fd = frame.data;
  const keyed = Buffer.alloc(fw * fh * 4);
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const i = y * fw + x;
      const r = fd[i * 4];
      const g = fd[i * 4 + 1];
      const b = fd[i * 4 + 2];
      const a = fd[i * 4 + 3];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const greenLead = g - Math.max(r * 1.04, b * 1.08);
      // 只保留清晰绿色且有饱和度的叶片（剔除墙面暗灰与窗帘浅米色竖纹）
      let alpha = smoothstep(5, 18, greenLead) * smoothstep(0.18, 0.34, sat);
      const edgeFadeX = Math.min(smoothstep(0, 24, x), smoothstep(0, 24, fw - 1 - x));
      const edgeFadeY = Math.min(smoothstep(0, 24, y), smoothstep(0, 24, fh - 1 - y));
      const inInnerHole = x > 280 && x < fw - 280 && y > 130 && y < fh - 160;
      if (inInnerHole && a > 40) {
        alpha = Math.max(alpha, smoothstep(6, 18, g - Math.max(r * 1.04, b * 1.05)) * smoothstep(0.16, 0.3, sat));
      }
      keyed[i * 4] = Math.round(r * 0.78);
      keyed[i * 4 + 1] = Math.round(g * 0.86);
      keyed[i * 4 + 2] = Math.round(b * 0.78);
      keyed[i * 4 + 3] = Math.round(alpha * a * (inInnerHole ? 1 : edgeFadeX * edgeFadeY));
    }
  }
  const keyedImg = () => sharp(keyed, { raw: { width: fw, height: fh, channels: 4 } });
  // 截取左上垂藤与右上垂藤（干净透明底）
  await keyedImg().extract({ left: 260, top: 120, width: 320, height: 340 }).blur(1.1).webp({ quality: 90, alphaQuality: 92 }).toFile(path.join(OUT, 'foliage-left.webp'));
  await keyedImg().extract({ left: fw - 560, top: 120, width: 320, height: 320 }).blur(1.1).webp({ quality: 90, alphaQuality: 92 }).toFile(path.join(OUT, 'foliage-right.webp'));

  // 6. 从 room-day.webp 右下角提取真实的龟背竹近景叶片（高饱和翠绿）作为近景虚化前景
  const monX = 1150;
  const monY = 440;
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
    .blur(1.8)
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(path.join(OUT, 'foliage-monstera.webp'));

  console.log('v3 assets written to', OUT);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
