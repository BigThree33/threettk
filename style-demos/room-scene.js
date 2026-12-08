import * as THREE from './vendor/three.module.min.js';

const Samo = window.Samo || { SPRITES: {}, PAL: {} };

const P = {
  ink: '#0a0a14',
  panel: '#15152b',
  card: '#211f3f',
  line: '#323354',
  mint: '#4be1c3',
  purple: '#8b7cff',
  yellow: '#ffd23f',
  pink: '#ff6b9d',
  text: '#eceafc',
  muted: '#9b9ab8',
  wallBack: '#3a3670',
  wallSide: '#2f2c60',
  trim: '#514d94',
  floor: ['#39346e', '#403a7a', '#322d62'],
  wood: '#5d4f96',
  woodDark: '#463b7c',
  sheet: '#d9d6f2',
  pillow: '#eceafc',
  metal: '#1b1a36',
  rail: '#4a4780',
  leaf: '#2fae97',
  leafLight: '#3cc7ad',
  skin: '#f7cfae',
  fur: '#fffdf7',
  furShade: '#d9dee8',
  dogDark: '#2b2b3b',
  dogPink: '#f2868f'
};

const PX = 22;

// 房间里的 8 个可点区域。period 表示该内容属于「白天的我」还是「夜晚的我」。
export const HOTSPOTS = [
  { id: 'about', label: '我是谁', period: 'night', center: [0.95, 2.45, 0.14], size: [0.95, 0.95, 0.3], focus: [1.5, 1.9, 1.3], zoom: 1.45 },
  { id: 'projects', label: '项目', period: 'day', center: [4.55, 1.75, 0.62], size: [1.75, 1.2, 0.5], focus: [4.6, 1.35, 1.2], zoom: 1.45 },
  { id: 'stack', label: '技术栈', period: 'day', center: [0.5, 1.25, 4.5], size: [0.85, 2.5, 1.7], focus: [1.5, 1.2, 4.1], zoom: 1.35 },
  { id: 'awards', label: '获奖', period: 'day', center: [4.6, 2.68, 0.22], size: [1.85, 0.62, 0.42], focus: [4.6, 1.75, 1.0], zoom: 1.55 },
  { id: 'resume', label: '简历', period: 'day', center: [5.3, 1.1, 0.62], size: [0.78, 0.3, 0.6], focus: [5.0, 1.25, 1.1], zoom: 1.85 },
  { id: 'now', label: '近况', period: 'night', center: [1.25, 0.75, 1.8], size: [2.2, 1.1, 3.3], focus: [1.7, 1.0, 1.9], zoom: 1.35 },
  { id: 'dog', label: '萨摩耶', period: 'night', center: [2.85, 0.6, 4.05], size: [1.5, 1.1, 1.5], focus: [3.0, 0.85, 3.9], zoom: 1.6 },
  { id: 'photos', label: '摄影', period: 'night', center: [7.75, 0.62, 4.75], size: [1.05, 0.85, 1.05], focus: [7.7, 0.75, 4.2], zoom: 1.6 }
];

const ACTIONS = {
  code: '键盘在响，屏幕在亮。萨摩耶在窝里打呼。',
  sleep: '存档中……一人一狗都睡着了。',
  balcony: '去阳台吹吹风，城市的灯刚亮起来。',
  pet: '下班第一件事：蹲下来摸摸狗。'
};

const PERIODS = {
  night: { clear: '#0a0a14', hemiSky: '#f2f0ff', hemiGround: '#2a2650', hemi: 2.0, sun: '#d9d6ff', sunPower: 1.7, points: 1, glow: 1, grid: '#0a0a14', gridLine: '#14142a' },
  day: { clear: '#dfe4f7', hemiSky: '#ffffff', hemiGround: '#b9c4e8', hemi: 2.7, sun: '#fff4dc', sunPower: 2.5, points: 0.22, glow: 0.3, grid: '#dfe4f7', gridLine: '#c7cfea' }
};

export function createRoom({ canvas, stage, message, onSelect, onHover, onAction, onPeriod }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const room = new THREE.Group();
  scene.add(room);

  const camera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 120);
  const lookAt = new THREE.Vector3(4.4, 1.2, 2.9);
  const focus = lookAt.clone();
  const focusTarget = lookAt.clone();
  const view = { azimuth: Math.PI / 4, elevation: 0.62, zoom: 1, zoomTarget: 1 };
  const insets = { right: 0, bottom: 0 };
  const bounds = new THREE.Box3(new THREE.Vector3(-0.16, -0.42, -0.16), new THREE.Vector3(9.3, 3.28, 5.7));
  let baseHalf = 6;

  function measure() {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const point = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
    }
    return { minX, maxX, minY, maxY };
  }

  function fit() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const center = focus.clone().applyMatrix4(camera.matrixWorldInverse);
    const half = baseHalf / view.zoom;
    const usableW = Math.max(1, width - insets.right);
    const usableH = Math.max(1, height - insets.bottom);
    const ndcX = usableW / width - 1;
    const ndcY = 1 - usableH / height;
    camera.left = center.x - ndcX * half * aspect - half * aspect;
    camera.right = center.x - ndcX * half * aspect + half * aspect;
    camera.top = center.y - ndcY * half + half;
    camera.bottom = center.y - ndcY * half - half;
    camera.updateProjectionMatrix();
  }

  function placeCamera() {
    const distance = 40;
    camera.position.set(
      lookAt.x + distance * Math.cos(view.elevation) * Math.sin(view.azimuth),
      lookAt.y + distance * Math.sin(view.elevation),
      lookAt.z + distance * Math.cos(view.elevation) * Math.cos(view.azimuth)
    );
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const { minX, maxX, minY, maxY } = measure();
    baseHalf = Math.max((maxY - minY) / 2, (maxX - minX) / (2 * (width / height))) * 1.02;
    fit();
  }

  // ---------- 建模工具 ----------
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cubeEdges = new THREE.EdgesGeometry(cube);
  const outlineMaterial = new THREE.LineBasicMaterial({ color: P.ink });
  const materials = new Map();
  const glows = [];

  function lit(color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    }
    return materials.get(color);
  }

  function unlit(color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    }
    return materials.get(color);
  }

  function resolve(color) {
    return typeof color === 'string' ? lit(color) : color;
  }

  function box(parent, x, y, z, w, h, d, color, outline = true) {
    const mesh = new THREE.Mesh(cube, resolve(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outline) mesh.add(new THREE.LineSegments(cubeEdges, outlineMaterial));
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, x, y, z, top, bottom, height, color, segments = 10, outline = true) {
    const geometry = new THREE.CylinderGeometry(top, bottom, height, segments);
    const mesh = new THREE.Mesh(geometry, resolve(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outline) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 40), outlineMaterial));
    parent.add(mesh);
    return mesh;
  }

  function group(parent, x = 0, y = 0, z = 0) {
    const result = new THREE.Group();
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }

  function texture(width, height, paint) {
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    paint(source.getContext('2d'), width, height);
    const result = new THREE.CanvasTexture(source);
    result.colorSpace = THREE.SRGBColorSpace;
    result.magFilter = THREE.NearestFilter;
    result.minFilter = THREE.NearestFilter;
    result.generateMipmaps = false;
    return result;
  }

  function panel(parent, x, y, z, w, h, map, { shaded = false, rotation = null } = {}) {
    const material = shaded ? new THREE.MeshLambertMaterial({ map }) : new THREE.MeshBasicMaterial({ map });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.receiveShadow = shaded;
    parent.add(mesh);
    return mesh;
  }

  function rng(seed) {
    let state = seed;
    return () => (state = (state * 16807) % 2147483647) / 2147483647;
  }

  const glowTexture = (() => {
    const source = document.createElement('canvas');
    source.width = source.height = 64;
    const context = source.getContext('2d');
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.4)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(source);
  })();

  function glow(parent, x, y, z, size, color, opacity = 0.45) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sprite.scale.setScalar(size);
    sprite.position.set(x, y, z);
    sprite.userData.baseOpacity = opacity;
    parent.add(sprite);
    glows.push(sprite);
    return sprite;
  }

  function marker(parent, map, size) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    sprite.scale.set(size, size * map.image.height / map.image.width, 1);
    parent.add(sprite);
    return sprite;
  }

  function plant(parent, x, y, z, scale = 1, potColor = P.wood) {
    const pot = group(parent, x, y, z);
    pot.scale.setScalar(scale);
    cylinder(pot, 0, 0.2, 0, 0.22, 0.16, 0.4, potColor, 8);
    box(pot, 0, 0.7, 0, 0.05, 0.6, 0.05, P.leaf, false);
    [[-0.2, 0.68, 0, -0.6], [0.18, 0.9, 0.05, 0.7], [-0.12, 1.12, -0.05, -0.45], [0.1, 1.3, 0, 0.4]].forEach(([lx, ly, lz, angle], index) => {
      const leaf = box(pot, lx, ly, lz, 0.34, 0.12, 0.24, index % 2 ? P.leafLight : P.leaf, false);
      leaf.rotation.z = angle;
    });
    return pot;
  }

  // ---------- 房间外壳 ----------
  const W = 7;
  const D = 5.6;
  const H = 3.2;

  const floorTexture = texture(W * PX, D * PX, (context, width, height) => {
    const random = rng(11);
    for (let row = 0; row < height; row += 10) {
      let x = -Math.floor(random() * 30);
      while (x < width) {
        const length = 28 + Math.floor(random() * 3) * 10;
        context.fillStyle = P.floor[Math.floor(random() * 3)];
        context.fillRect(x, row, length, 10);
        context.fillStyle = '#231f4a';
        context.fillRect(x + length - 1, row, 1, 10);
        x += length;
      }
      context.fillStyle = '#231f4a';
      context.fillRect(0, row + 9, width, 1);
    }
  });

  box(room, W / 2, -0.22, D / 2, W + 0.32, 0.4, D + 0.32, P.ink, false);
  const floor = panel(room, W / 2, 0, D / 2, W, D, floorTexture, { shaded: true, rotation: [-Math.PI / 2, 0, 0] });
  floor.castShadow = false;

  box(room, W / 2 + 0.08, H / 2, -0.08, W + 0.32, H, 0.16, P.wallBack);
  box(room, -0.08, H / 2, D / 2, 0.16, H, D + 0.16, P.wallSide);
  box(room, W / 2 + 0.08, H + 0.04, -0.08, W + 0.36, 0.08, 0.22, P.trim);
  box(room, -0.08, H + 0.04, D / 2 + 0.04, 0.22, 0.08, D + 0.24, P.trim);
  box(room, W / 2, 0.09, 0.03, W, 0.18, 0.06, P.ink, false);
  box(room, 0.03, 0.09, D / 2, 0.06, 0.18, D, P.ink, false);

  // ---------- 城市天际线（昼 / 夜两套） ----------
  function paintSkyline(context, width, height, density, sky, day) {
    const random = rng(density);
    context.clearRect(0, 0, width, height);
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(1, sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    context.fillStyle = day ? '#fff6c9' : P.yellow;
    context.fillRect(width - 40, 4, 9, 9);
    if (!day) {
      context.fillStyle = '#e0b534';
      context.fillRect(width - 36, 8, 3, 3);
    }
    for (let index = 0; index < 30; index++) {
      context.fillStyle = day ? '#ffffff' : (index % 6 ? '#4a4870' : P.text);
      context.fillRect(Math.floor(random() * width), Math.floor(random() * height * 0.55), 1, 1);
    }
    let x = 0;
    while (x < width) {
      const buildingWidth = 8 + Math.floor(random() * 12);
      const buildingHeight = height * (0.28 + random() * 0.62);
      const top = Math.round(height - buildingHeight);
      const tones = day ? ['#8d97bd', '#9da7cb', '#7c86ad'] : ['#15152b', '#1b1a36', '#211f3f'];
      context.fillStyle = tones[Math.floor(random() * 3)];
      context.fillRect(x, top, buildingWidth, height - top);
      for (let wy = top + 3; wy < height - 2; wy += 4) {
        for (let wx = x + 2; wx < x + buildingWidth - 2; wx += 3) {
          if (random() < (day ? 0.3 : 0.42)) {
            context.fillStyle = day
              ? ['#ffffff', '#dbe5ff', '#c3d2f5'][Math.floor(random() * 3)]
              : [P.yellow, P.mint, P.pink, '#6a68a0'][Math.floor(random() * 4)];
            context.fillRect(wx, wy, 1, 2);
          }
        }
      }
      x += buildingWidth + 1 + Math.floor(random() * 3);
    }
  }

  function skylineTexture(size, density, sky, day) {
    return texture(size[0], size[1], (context, width, height) => paintSkyline(context, width, height, density, sky, day));
  }

  const windowTextures = {
    night: skylineTexture([44, 28], 23, ['#1a1740', '#3b2a68'], false),
    day: skylineTexture([44, 28], 23, ['#8ec5ff', '#eaf3ff'], true)
  };
  const skylineTextures = {
    night: skylineTexture([264, 57], 7, ['#1a1740', '#3b2a68'], false),
    day: skylineTexture([264, 57], 7, ['#8ec5ff', '#eaf3ff'], true)
  };
  const skylineMaterial = new THREE.MeshBasicMaterial({ map: skylineTextures.night, alphaTest: 0.5 });
  const backSkyline = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.2), skylineMaterial);
  backSkyline.position.set(4, 2.14, -1.5);
  const sideSkyline = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.2), skylineMaterial);
  sideSkyline.rotation.y = Math.PI / 2;
  sideSkyline.position.set(-1.5, 2.14, 3.4);
  scene.add(backSkyline, sideSkyline);

  function gridTexture(base, line) {
    const result = texture(PX, PX, (context, width, height) => {
      context.fillStyle = base;
      context.fillRect(0, 0, width, height);
      context.fillStyle = line;
      context.fillRect(0, 0, width, 1);
      context.fillRect(0, 0, 1, height);
    });
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.repeat.set(64, 64);
    return result;
  }
  const gridTextures = { night: gridTexture(PERIODS.night.grid, PERIODS.night.gridLine), day: gridTexture(PERIODS.day.grid, PERIODS.day.gridLine) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshBasicMaterial({ map: gridTextures.night }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(4, -0.46, 3);
  scene.add(ground);

  // ---------- 左墙窗户 ----------
  const windowFrame = group(room, 0, 2.05, 2.05);
  const windowPanel = panel(windowFrame, 0.03, 0, 0, 2.0, 1.3, windowTextures.night, { rotation: [0, Math.PI / 2, 0] });
  box(windowFrame, 0.06, 0.7, 0, 0.12, 0.1, 2.24, P.trim);
  box(windowFrame, 0.08, -0.7, 0, 0.2, 0.1, 2.3, P.trim);
  box(windowFrame, 0.06, 0, -1.07, 0.12, 1.3, 0.1, P.trim);
  box(windowFrame, 0.06, 0, 1.07, 0.12, 1.3, 0.1, P.trim);
  box(windowFrame, 0.07, 0, 0, 0.08, 1.3, 0.06, P.trim, false);
  box(windowFrame, 0.1, 0.86, 0, 0.05, 0.05, 2.6, P.ink, false);
  box(windowFrame, 0.1, 0.44, -1.2, 0.07, 1.5, 0.36, P.woodDark);
  box(windowFrame, 0.1, 0.44, 1.2, 0.07, 1.5, 0.36, P.woodDark);

  // ---------- 床 ----------
  const bed = group(room, 1.25, 0, 1.8);
  box(bed, 0, 0.3, 0, 2.1, 0.42, 3.2, P.wood);
  [[-0.95, -1.5], [0.95, -1.5], [-0.95, 1.5], [0.95, 1.5]].forEach(([x, z]) => box(bed, x, 0.06, z, 0.16, 0.12, 0.16, P.ink, false));
  box(bed, 0, 0.95, -1.56, 2.14, 1.2, 0.16, P.woodDark);
  box(bed, 0, 1.58, -1.56, 2.0, 0.06, 0.18, unlit(P.pink), false);
  box(bed, 0, 0.66, 0.03, 2.0, 0.28, 3.06, P.sheet);
  box(bed, 0, 0.88, -1.12, 1.3, 0.18, 0.6, P.pillow);
  const duvet = group(bed, 0, 0.9, 0.5);
  box(duvet, 0, 0, 0, 2.04, 0.2, 2.0, P.purple);
  box(duvet, 0, 0.11, -0.86, 2.06, 0.05, 0.3, P.mint);
  box(duvet, 0, 0.105, 0.5, 2.05, 0.02, 0.16, P.pink, false);
  glow(bed, 0, 1.7, -1.5, 2.6, P.pink, 0.22);

  const nightstand = group(room, 2.75, 0, 0.5);
  box(nightstand, 0, 0.33, 0, 0.62, 0.66, 0.6, P.wood);
  box(nightstand, 0, 0.68, 0, 0.68, 0.06, 0.66, P.woodDark);
  box(nightstand, 0, 0.42, 0.31, 0.44, 0.2, 0.02, P.woodDark, false);
  box(nightstand, 0, 0.42, 0.33, 0.12, 0.04, 0.03, P.yellow, false);
  cylinder(nightstand, 0, 0.76, 0, 0.12, 0.15, 0.08, P.ink, 8);
  cylinder(nightstand, 0, 0.95, 0, 0.025, 0.025, 0.32, P.ink, 6, false);
  cylinder(nightstand, 0, 1.2, 0, 0.16, 0.26, 0.3, unlit(P.yellow), 8);
  glow(nightstand, 0, 1.2, 0, 2.2, P.yellow, 0.3);

  // ---------- 书桌 ----------
  const desk = group(room, 4.9, 0, 0.85);
  box(desk, 0, 0.95, 0, 3.0, 0.1, 1.3, P.wood);
  [[-1.38, -0.55], [1.38, -0.55], [-1.38, 0.55], [1.38, 0.55]].forEach(([x, z]) => box(desk, x, 0.45, z, 0.1, 0.9, 0.1, P.metal));
  box(desk, 1.05, 0.6, 0, 0.7, 0.6, 1.1, P.woodDark);
  box(desk, 1.05, 0.7, 0.56, 0.2, 0.04, 0.03, P.yellow, false);
  box(desk, 1.05, 0.45, 0.56, 0.2, 0.04, 0.03, P.yellow, false);
  box(room, 4.9, 1.03, 0.05, 2.8, 0.05, 0.05, unlit(P.mint), false);
  glow(room, 4.9, 1.05, 0.1, 3.4, P.mint, 0.2);

  const CODE_LINES = [[10, 0], [16, 2], [12, 2], [20, 2], [14, 4], [8, 2], [18, 2], [11, 4], [15, 2], [9, 0]];
  const CODE_COLORS = [P.mint, P.purple, P.yellow, P.pink];
  const CODE_TOTAL = CODE_LINES.reduce((sum, line) => sum + line[0], 0);
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 32;
  codeCanvas.height = 18;
  const codeTexture = new THREE.CanvasTexture(codeCanvas);
  codeTexture.colorSpace = THREE.SRGBColorSpace;
  codeTexture.magFilter = THREE.NearestFilter;
  codeTexture.minFilter = THREE.NearestFilter;
  codeTexture.generateMipmaps = false;

  function paintCode(typed, cursorOn) {
    const context = codeCanvas.getContext('2d');
    context.fillStyle = P.ink;
    context.fillRect(0, 0, 32, 18);
    context.fillStyle = P.card;
    context.fillRect(0, 0, 32, 3);
    [P.pink, P.yellow, P.mint].forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(2 + index * 3, 1, 1, 1);
    });
    context.fillStyle = P.panel;
    context.fillRect(0, 3, 6, 15);
    context.fillStyle = '#4a4870';
    for (let index = 0; index < 5; index++) context.fillRect(2, 5 + index * 3, 3 - (index % 2), 1);
    let left = typed;
    let cursor = null;
    CODE_LINES.forEach(([length, indent], index) => {
      const y = 4 + index * 1.4;
      const row = Math.round(y);
      if (left <= 0) return;
      const drawn = Math.min(length, left);
      context.fillStyle = CODE_COLORS[index % CODE_COLORS.length];
      context.fillRect(8 + indent, row, drawn, 1);
      left -= drawn;
      if (left <= 0) cursor = [8 + indent + drawn, row];
    });
    if (cursorOn && cursor) {
      context.fillStyle = P.text;
      context.fillRect(Math.min(cursor[0], 30), cursor[1], 1, 1);
    }
    codeTexture.needsUpdate = true;
  }
  paintCode(CODE_TOTAL, true);

  const terminalTexture = texture(12, 22, (context, width, height) => {
    context.fillStyle = P.ink;
    context.fillRect(0, 0, width, height);
    context.fillStyle = P.card;
    context.fillRect(0, 0, width, 2);
    const random = rng(3);
    for (let y = 4; y < 19; y += 2) {
      context.fillStyle = random() < 0.3 ? P.yellow : P.mint;
      context.fillRect(1 + Math.floor(random() * 2), y, 3 + Math.floor(random() * 6), 1);
    }
    context.fillStyle = P.text;
    context.fillRect(1, 20, 2, 1);
  });

  const keyboardTexture = texture(21, 8, (context, width, height) => {
    context.fillStyle = P.metal;
    context.fillRect(0, 0, width, height);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 7; col++) {
        context.fillStyle = (row === 0 && col === 0) ? P.mint : (row === 2 && col === 6) ? P.pink : (row === 1 && col === 3) ? P.yellow : P.text;
        context.fillRect(col * 3, row * 3, 2, 2);
      }
    }
  });

  const monitor = group(desk, -0.35, 1.0, -0.32);
  box(monitor, 0, 0.03, 0, 0.5, 0.06, 0.3, P.ink);
  box(monitor, 0, 0.25, -0.06, 0.1, 0.44, 0.08, P.ink, false);
  box(monitor, 0, 0.7, 0, 1.56, 0.93, 0.08, P.ink);
  panel(monitor, 0, 0.7, 0.045, 1.44, 0.81, codeTexture);
  glow(monitor, 0, 0.7, 0.1, 2.6, P.mint, 0.16);

  const sideMonitor = group(desk, -1.2, 1.0, -0.18);
  sideMonitor.rotation.y = 0.5;
  box(sideMonitor, 0, 0.03, 0, 0.36, 0.06, 0.26, P.ink);
  box(sideMonitor, 0, 0.22, -0.05, 0.08, 0.38, 0.07, P.ink, false);
  box(sideMonitor, 0, 0.66, 0, 0.62, 1.1, 0.07, P.ink);
  panel(sideMonitor, 0, 0.66, 0.04, 0.54, 0.99, terminalTexture);

  box(desk, -0.3, 1.03, 0.36, 0.95, 0.06, 0.34, P.ink);
  panel(desk, -0.3, 1.062, 0.36, 0.9, 0.3, keyboardTexture, { rotation: [-Math.PI / 2, 0, 0] });
  box(desk, 0.45, 1.012, 0.38, 0.5, 0.02, 0.4, P.mint, false);
  box(desk, 0.45, 1.05, 0.38, 0.12, 0.06, 0.2, P.text, false);
  cylinder(desk, 0.98, 1.1, 0.3, 0.1, 0.09, 0.2, P.pink, 8);
  box(desk, 1.1, 1.1, 0.3, 0.06, 0.12, 0.04, P.pink, false);
  const duck = group(desk, -1.2, 1.0, 0.42);
  box(duck, 0, 0.08, 0, 0.2, 0.14, 0.16, P.yellow, false);
  box(duck, 0, 0.2, 0.04, 0.14, 0.12, 0.14, P.yellow, false);
  box(duck, 0, 0.19, 0.13, 0.07, 0.04, 0.06, '#ff9f43', false);
  plant(desk, 1.3, 1.0, -0.35, 0.36, P.woodDark);

  [[5.75, 2.05, P.yellow], [5.98, 2.32, P.pink], [6.18, 2.02, P.mint]].forEach(([x, y, color]) => {
    box(room, x, y, 0.02, 0.24, 0.24, 0.02, color, false);
  });

  // ---------- 简历文件（新增，桌上） ----------
  const resumeTexture = texture(20, 15, (context, width, height) => {
    context.fillStyle = P.text;
    context.fillRect(0, 0, width, height);
    context.fillStyle = P.mint;
    context.fillRect(1, 1, 18, 3);
    context.fillStyle = P.ink;
    context.fillRect(1, 5, 9, 1);
    context.fillStyle = P.muted;
    for (let y = 7; y < 14; y += 2) context.fillRect(1, y, 12 + (y % 3) * 2, 1);
  });
  const resumeDoc = group(desk, 0.4, 1.0, -0.25);
  resumeDoc.rotation.y = -0.18;
  box(resumeDoc, 0, 0.015, 0, 0.62, 0.03, 0.46, P.yellow);
  panel(resumeDoc, 0.02, 0.034, 0.01, 0.5, 0.36, resumeTexture, { rotation: [-Math.PI / 2, 0, 0] });

  // ---------- 椅子 ----------
  const chair = group(room, 4.55, 0, 2.0);
  box(chair, 0, 0.52, 0, 0.7, 0.14, 0.66, '#2d2a5a');
  box(chair, 0, 0.86, 0.3, 0.62, 0.42, 0.12, '#3d3a78');
  box(chair, 0, 1.11, 0.3, 0.36, 0.1, 0.12, P.mint);
  box(chair, 0, 0.25, 0, 0.09, 0.5, 0.09, P.ink, false);
  box(chair, 0, 0.05, 0, 0.8, 0.08, 0.1, P.ink);
  box(chair, 0, 0.05, 0, 0.1, 0.08, 0.8, P.ink);

  // ---------- 地毯与狗窝 ----------
  const rugTexture = texture(64, 48, (context, width, height) => {
    context.fillStyle = '#6f63d9';
    context.fillRect(0, 0, width, height);
    context.fillStyle = P.mint;
    context.fillRect(2, 2, width - 4, height - 4);
    context.fillStyle = '#5a4fc0';
    context.fillRect(4, 4, width - 8, height - 8);
    const face = Samo.SPRITES.face || [];
    face.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = Samo.PAL[row[x]];
        if (color) {
          context.fillStyle = color;
          context.fillRect(16 + x * 2, 9 + y * 2, 2, 2);
        }
      }
    });
  });
  panel(room, 3.5, 0.012, 3.7, 2.9, 2.2, rugTexture, { shaded: true, rotation: [-Math.PI / 2, 0, 0] });
  cylinder(room, 2.85, 0.1, 4.05, 0.72, 0.78, 0.2, P.pink, 12);
  cylinder(room, 2.85, 0.17, 4.05, 0.56, 0.56, 0.1, P.text, 12, false);
  cylinder(room, 1.5, 0.07, 5.15, 0.2, 0.16, 0.14, P.mint, 8);

  // ---------- 书架 ----------
  const shelf = group(room, 0.45, 0, 4.5);
  box(shelf, 0, 1.2, 0, 0.6, 2.4, 1.6, P.woodDark);
  [0.06, 0.66, 1.26, 1.86].forEach((y) => box(shelf, 0.03, y, 0, 0.56, 0.05, 1.5, P.wood, false));
  const bookColors = [P.mint, P.purple, P.yellow, P.pink, P.text, P.muted, P.leaf];
  const bookRandom = rng(5);
  [0.09, 0.69, 1.29, 1.89].forEach((base, level) => {
    let z = -0.68;
    while (z < 0.62) {
      const thickness = 0.08 + Math.floor(bookRandom() * 3) * 0.03;
      const height = 0.3 + Math.floor(bookRandom() * 3) * 0.06;
      if (level === 2 && z > -0.25) break;
      box(shelf, 0.05, base + height / 2, z + thickness / 2, 0.42, height, thickness, bookColors[Math.floor(bookRandom() * bookColors.length)], false);
      z += thickness + 0.015;
    }
  });
  box(shelf, 0.08, 1.45, 0.32, 0.44, 0.3, 0.62, P.ink);
  const serverLeds = [0, 1, 2, 3].map((index) => {
    const material = new THREE.MeshBasicMaterial({ color: index % 2 ? P.mint : P.pink });
    box(shelf, 0.31, 1.45, 0.12 + index * 0.13, 0.02, 0.05, 0.05, material, false);
    return material;
  });
  plant(shelf, 0, 2.4, -0.45, 0.42, P.wood);
  box(shelf, 0, 2.5, 0.4, 0.3, 0.2, 0.3, P.ink);
  box(shelf, 0.16, 2.5, 0.4, 0.02, 0.12, 0.2, unlit(P.purple), false);

  // ---------- 主机 ----------
  const tower = group(room, 6.72, 0, 0.6);
  box(tower, 0, 0.5, 0, 0.36, 1.0, 0.72, P.panel);
  box(tower, 0.19, 0.5, 0, 0.02, 0.86, 0.6, unlit('#2a2350'), false);
  const fanMaterials = [0, 1, 2, 3].map((index) => {
    const material = new THREE.MeshBasicMaterial({ color: CODE_COLORS[index] });
    if (index < 3) box(tower, 0, 0.22 + index * 0.28, 0.37, 0.24, 0.24, 0.02, material, false);
    else box(tower, 0.13, 0.45, 0, 0.06, 0.07, 0.46, material, false);
    return material;
  });
  glow(tower, 0.3, 0.5, 0.3, 1.6, P.purple, 0.25);

  // ---------- 墙面装饰 ----------
  function picture(parent, x, y, z, size, map, rotationY = 0) {
    const frame = group(parent, x, y, z);
    frame.rotation.y = rotationY;
    box(frame, 0, 0, 0, size + 0.12, size + 0.12, 0.06, P.ink);
    panel(frame, 0, 0, 0.035, size, size, map);
    return frame;
  }

  const portraitTexture = texture(18, 18, (context, width, height) => {
    context.fillStyle = P.card;
    context.fillRect(0, 0, width, height);
    (Samo.SPRITES.portrait || []).forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = Samo.PAL[row[x]];
        if (color) {
          context.fillStyle = color;
          context.fillRect(1 + x, 1 + y, 1, 1);
        }
      }
    });
  });
  const dogPosterTexture = texture(18, 18, (context, width, height) => {
    context.fillStyle = '#1d4d4a';
    context.fillRect(0, 0, width, height);
    (Samo.SPRITES.face || []).forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = Samo.PAL[row[x]];
        if (color) {
          context.fillStyle = color;
          context.fillRect(1 + x, 1 + y, 1, 1);
        }
      }
    });
  });
  picture(room, 0.95, 2.45, 0.03, 0.8, portraitTexture);
  picture(room, 1.95, 2.45, 0.03, 0.8, dogPosterTexture);

  const clock = group(room, 3.2, 2.5, 0.02);
  box(clock, 0, 0, 0, 0.66, 0.66, 0.06, P.ink);
  box(clock, 0, 0, 0.035, 0.56, 0.56, 0.02, P.text, false);
  const hourHand = group(clock, 0, 0, 0.05);
  box(hourHand, 0, 0.12, 0, 0.06, 0.26, 0.02, P.ink, false);
  const minuteHand = group(clock, 0, 0, 0.06);
  box(minuteHand, 0, 0.18, 0, 0.04, 0.38, 0.02, P.purple, false);

  const ledTexture = texture(28, 1, (context, width) => {
    const stops = [P.mint, P.purple, P.pink, P.purple];
    for (let x = 0; x < width; x++) {
      context.fillStyle = stops[Math.floor((x / width) * stops.length)];
      context.fillRect(x, 0, 1, 1);
    }
  });
  ledTexture.wrapS = THREE.RepeatWrapping;
  ledTexture.repeat.set(5, 1);
  const ledMaterial = new THREE.MeshBasicMaterial({ map: ledTexture });
  box(room, W / 2, 3.06, 0.04, W, 0.07, 0.05, ledMaterial, false);
  glow(room, W / 2, 2.9, 0.2, 6.5, P.purple, 0.12);

  const neon = group(room, 0.03, 2.78, 4.5);
  neon.rotation.y = Math.PI / 2;
  const neonMaterial = new THREE.MeshBasicMaterial({ color: P.mint });
  box(neon, 0, 0, 0, 1.7, 0.72, 0.03, P.ink, false);
  function neonBar(x1, y1, x2, y2) {
    const bar = box(neon, (x1 + x2) / 2, (y1 + y2) / 2, 0.04, Math.hypot(x2 - x1, y2 - y1) + 0.05, 0.06, 0.05, neonMaterial, false);
    bar.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  }
  neonBar(-0.62, 0, -0.42, 0.16);
  neonBar(-0.62, 0, -0.42, -0.16);
  neonBar(-0.08, -0.2, 0.08, 0.2);
  neonBar(0.42, 0.16, 0.62, 0);
  neonBar(0.42, -0.16, 0.62, 0);
  glow(neon, 0, 0, 0.15, 2.4, P.mint, 0.22);

  // ---------- 奖杯架（新增，显示器上方的墙面） ----------
  const trophyShelf = group(room, 4.6, 2.45, 0.14);
  box(trophyShelf, 0, 0, 0, 1.75, 0.06, 0.28, P.wood);
  [P.yellow, P.mint, P.pink, P.purple, P.yellow].forEach((color, index) => {
    const trophy = group(trophyShelf, -0.64 + index * 0.32, 0.03, 0);
    box(trophy, 0, 0.03, 0, 0.17, 0.06, 0.17, P.ink, false);
    box(trophy, 0, 0.12, 0, 0.06, 0.12, 0.06, color, false);
    box(trophy, 0, 0.26, 0, 0.2, 0.16, 0.2, color);
  });

  // ---------- 阳台 ----------
  const tileTexture = texture(51, 117, (context, width, height) => {
    const tones = ['#2c2954', '#272449'];
    for (let y = 0; y < height; y += 11) {
      for (let x = 0; x < width; x += 11) {
        context.fillStyle = tones[((x / 11) + (y / 11)) % 2];
        context.fillRect(x, y, 11, 11);
        context.fillStyle = '#1b1838';
        context.fillRect(x, y, 11, 1);
        context.fillRect(x, y, 1, 11);
      }
    }
  });
  box(room, 8.15, -0.22, 2.95, 2.3, 0.4, 5.3, P.ink, false);
  panel(room, 8.15, 0, 2.95, 2.3, 5.3, tileTexture, { shaded: true, rotation: [-Math.PI / 2, 0, 0] });
  box(room, 7.0, 0.03, 2.95, 0.1, 0.06, 5.3, P.metal, false);

  box(room, 9.24, 1.08, 2.95, 0.08, 0.08, 5.3, P.rail);
  box(room, 9.24, 0.2, 2.95, 0.05, 0.05, 5.3, P.rail, false);
  for (let index = 0; index <= 10; index++) box(room, 9.24, 0.64, 0.35 + index * 0.52, 0.05, 0.9, 0.05, P.rail, false);
  box(room, 8.15, 1.08, 0.35, 2.3, 0.08, 0.08, P.rail);
  box(room, 8.15, 0.2, 0.35, 2.3, 0.05, 0.05, P.rail, false);
  for (let index = 0; index <= 4; index++) box(room, 7.1 + index * 0.52, 0.64, 0.35, 0.05, 0.9, 0.05, P.rail, false);

  const bulbs = [];
  for (let index = 0; index <= 10; index++) {
    const color = [P.yellow, P.pink, P.mint][index % 3];
    bulbs.push(box(room, 9.2, 1.2, 0.4 + index * 0.51, 0.09, 0.09, 0.09, unlit(color), false));
  }
  glow(room, 9.1, 1.3, 2.95, 5, P.yellow, 0.1);

  box(room, 7.0, 1.5, 0.35, 0.09, 3.0, 0.09, P.trim, false);
  box(room, 7.0, 1.5, 1.75, 0.09, 3.0, 0.09, P.trim, false);
  box(room, 7.0, 3.02, 1.05, 0.09, 0.09, 1.49, P.trim, false);
  const glass = new THREE.MeshBasicMaterial({ color: '#8b7cff', transparent: true, opacity: 0.12, depthWrite: false });
  box(room, 7.0, 1.5, 1.05, 0.03, 2.9, 1.31, glass, false);

  plant(room, 8.8, 0, 0.95, 0.95, P.wood);
  box(room, 8.92, 0.22, 4.5, 0.4, 0.44, 1.5, P.woodDark);
  box(room, 8.92, 0.46, 4.5, 0.34, 0.04, 1.44, P.ink, false);
  for (let index = 0; index < 5; index++) {
    const stem = box(room, 8.92, 0.72 + (index % 2) * 0.08, 3.92 + index * 0.29, 0.1, 0.5, 0.18, index % 2 ? P.leafLight : P.leaf, false);
    stem.rotation.x = (index - 2) * 0.14;
  }
  cylinder(room, 7.75, 0.3, 4.75, 0.3, 0.24, 0.06, P.wood, 10);
  cylinder(room, 7.75, 0.15, 4.75, 0.05, 0.05, 0.3, P.ink, 6, false);
  cylinder(room, 7.75, 0.42, 4.75, 0.09, 0.08, 0.18, P.mint, 8);

  // ---------- 相机与照片（新增，阳台） ----------
  const cameraProp = group(room, 7.75, 0.33, 4.75);
  cameraProp.rotation.y = 0.6;
  box(cameraProp, 0, 0.09, 0, 0.34, 0.18, 0.2, P.ink);
  box(cameraProp, 0, 0.2, 0, 0.14, 0.06, 0.14, P.metal, false);
  box(cameraProp, 0, 0.09, 0.11, 0.16, 0.14, 0.06, P.metal, false);
  cylinder(cameraProp, 0, 0.09, 0.16, 0.07, 0.07, 0.06, P.mint, 8, false);

  const photoTexture = texture(18, 14, (context, width, height) => {
    context.fillStyle = P.text;
    context.fillRect(0, 0, width, height);
    context.fillStyle = P.purple;
    context.fillRect(1, 1, 16, 9);
    context.fillStyle = P.mint;
    context.fillRect(1, 7, 16, 3);
    context.fillStyle = P.yellow;
    context.fillRect(12, 2, 3, 3);
    context.fillStyle = P.muted;
    context.fillRect(1, 11, 8, 1);
  });
  [7.6, 8.15, 8.7].forEach((x, index) => {
    const photo = group(room, x, 0.86, 0.42);
    photo.rotation.z = (index - 1) * 0.08;
    box(photo, 0, 0, 0, 0.46, 0.36, 0.02, P.ink, false);
    panel(photo, 0, 0, 0.012, 0.4, 0.3, photoTexture);
  });

  // ---------- 人物 ----------
  function buildPerson(pose) {
    const actor = group(room);
    const hoodieDark = '#6f63d9';
    const hipY = pose === 'code' ? 0.72 : pose === 'balcony' ? 0.86 : 0.14;
    const lying = pose === 'sleep';

    const torso = group(actor, 0, hipY + 0.36, 0);
    box(torso, 0, 0, 0, 0.64, 0.7, 0.4, P.purple);
    box(torso, 0, -0.31, 0, 0.66, 0.1, 0.42, hoodieDark, false);
    box(torso, 0, 0.18, 0.205, 0.3, 0.22, 0.02, hoodieDark, false);
    box(torso, 0, 0.4, -0.2, 0.5, 0.26, 0.16, hoodieDark);
    box(torso, 0, 0.42, 0.02, 0.2, 0.12, 0.2, P.skin, false);

    const head = group(torso, 0, 0.72, 0.01);
    box(head, 0, 0, 0, 0.6, 0.56, 0.52, P.skin);
    box(head, 0, 0.27, -0.02, 0.66, 0.2, 0.58, P.mint);
    box(head, 0, 0.1, -0.25, 0.64, 0.36, 0.12, P.mint);
    box(head, -0.29, 0.12, -0.02, 0.1, 0.3, 0.5, P.mint);
    box(head, 0.29, 0.12, -0.02, 0.1, 0.3, 0.5, P.mint);
    box(head, -0.14, 0.18, 0.265, 0.3, 0.14, 0.05, P.mint, false);
    box(head, 0.16, 0.2, 0.265, 0.22, 0.09, 0.05, P.mint, false);
    box(head, 0, 0.37, 0, 0.74, 0.06, 0.12, P.ink, false);
    box(head, -0.35, 0.02, 0.02, 0.1, 0.24, 0.24, P.pink);
    box(head, 0.35, 0.02, 0.02, 0.1, 0.24, 0.24, P.pink);
    for (const x of [-0.14, 0.14]) {
      box(head, x, 0, 0.265, lying ? 0.11 : 0.07, lying ? 0.025 : 0.09, 0.02, '#1b1b2f', false);
    }
    box(head, 0, -0.16, 0.265, 0.1, 0.03, 0.02, '#d95763', false);

    const hands = [];
    let arm = null;
    let mug = null;
    if (pose === 'code') {
      for (const side of [-1, 1]) {
        box(torso, side * 0.4, 0.14, 0.03, 0.18, 0.42, 0.22, P.purple);
        const forearm = group(torso, side * 0.37, 0.02, 0.3);
        box(forearm, 0, 0, 0.1, 0.17, 0.17, 0.44, P.purple);
        box(forearm, 0, -0.01, 0.38, 0.16, 0.12, 0.16, P.skin, false);
        hands.push(forearm);
        box(actor, side * 0.18, hipY, 0.22, 0.26, 0.26, 0.6, P.dogDark);
        box(actor, side * 0.18, hipY - 0.33, 0.45, 0.24, 0.56, 0.24, P.dogDark);
        box(actor, side * 0.18, 0.09, 0.52, 0.28, 0.18, 0.42, P.text);
      }
    } else if (pose === 'pet') {
      box(torso, 0.4, 0.06, 0.02, 0.18, 0.52, 0.22, P.purple);
      box(torso, 0.4, -0.26, 0.02, 0.16, 0.14, 0.2, P.skin, false);
      box(torso, -0.4, 0.12, 0.05, 0.18, 0.4, 0.22, P.purple);
      arm = group(torso, -0.4, -0.06, 0.14);
      arm.rotation.set(-0.25, -0.35, 0);
      box(arm, 0, 0, 0.34, 0.17, 0.17, 0.6, P.purple);
      box(arm, 0, 0, 0.7, 0.16, 0.13, 0.16, P.skin, false);
      for (const side of [-1, 1]) {
        box(actor, side * 0.2, 0.13, 0.42, 0.26, 0.24, 0.7, P.dogDark);
        box(actor, side * 0.2, 0.13, 0.86, 0.28, 0.2, 0.2, P.text);
      }
    } else if (lying) {
      for (const side of [-1, 1]) {
        box(torso, side * 0.4, 0.02, 0.02, 0.18, 0.6, 0.22, P.purple);
        box(actor, side * 0.17, hipY - 0.36, 0, 0.26, 0.68, 0.28, P.dogDark);
      }
    } else {
      box(torso, 0.4, 0.06, 0.02, 0.18, 0.56, 0.22, P.purple);
      box(torso, 0.4, -0.28, 0.02, 0.16, 0.16, 0.2, P.skin, false);
      box(torso, -0.4, 0.06, 0.02, 0.18, 0.5, 0.22, P.purple);
      arm = group(torso, -0.4, -0.16, 0.06);
      arm.rotation.x = -1.15;
      box(arm, 0, 0, 0.2, 0.17, 0.17, 0.42, P.purple);
      box(arm, 0, 0, 0.46, 0.16, 0.14, 0.14, P.skin, false);
      mug = cylinder(torso, -0.4, 0.3, 0.3, 0.09, 0.08, 0.18, P.pink, 8);
      for (const side of [-1, 1]) {
        box(actor, side * 0.17, hipY - 0.36, 0, 0.26, 0.68, 0.28, P.dogDark);
        box(actor, side * 0.17, 0.09, 0.07, 0.3, 0.18, 0.44, P.text);
      }
    }
    return { actor, torso, head, hands, arm, mug };
  }

  // ---------- 萨摩耶 ----------
  function dogHead(parent, eyesOpen, x, y, z) {
    const head = group(parent, x, y, z);
    box(head, 0, 0, 0, 0.5, 0.4, 0.4, P.fur);
    box(head, -0.21, 0, 0.02, 0.16, 0.3, 0.34, P.fur);
    box(head, 0.21, 0, 0.02, 0.16, 0.3, 0.34, P.fur);
    box(head, 0, -0.08, 0.26, 0.24, 0.18, 0.2, P.fur);
    box(head, 0, -0.04, 0.37, 0.1, 0.07, 0.05, P.dogDark, false);
    for (const side of [-1, 1]) {
      box(head, side * 0.17, 0.26, -0.06, 0.14, 0.2, 0.1, P.fur);
      box(head, side * 0.17, 0.39, -0.06, 0.08, 0.1, 0.08, P.fur);
      box(head, side * 0.17, 0.25, -0.005, 0.07, 0.12, 0.02, P.dogPink, false);
      box(head, side * 0.13, 0.04, 0.205, eyesOpen ? 0.07 : 0.1, eyesOpen ? 0.08 : 0.025, 0.02, P.dogDark, false);
    }
    if (eyesOpen) box(head, 0, -0.17, 0.3, 0.08, 0.08, 0.03, P.dogPink, false);
    return head;
  }

  function buildDog(pose) {
    const dog = group(room);
    const parts = { dog };
    if (pose === 'sleep') {
      box(dog, 0, 0.27, -0.08, 0.72, 0.42, 0.95, P.fur);
      box(dog, 0, 0.1, -0.08, 0.78, 0.2, 1.02, P.furShade, false);
      parts.chest = group(dog, 0, 0.33, 0.32);
      box(parts.chest, 0, 0, 0, 0.7, 0.5, 0.5, P.fur);
      parts.head = dogHead(dog, false, 0, 0.44, 0.68);
      parts.head.scale.setScalar(1.3);
      for (const side of [-1, 1]) {
        box(dog, side * 0.17, 0.09, 0.8, 0.18, 0.14, 0.32, P.fur);
        box(dog, side * 0.34, 0.16, -0.34, 0.2, 0.26, 0.42, P.fur);
      }
      parts.tail = group(dog, 0.2, 0.5, -0.46);
      box(parts.tail, 0.04, 0.04, 0.1, 0.24, 0.24, 0.46, P.fur);
      box(parts.tail, 0.08, 0.14, 0.34, 0.2, 0.2, 0.2, P.fur);
    } else {
      box(dog, 0, 0.32, -0.12, 0.6, 0.52, 0.7, P.fur);
      box(dog, 0, 0.1, -0.12, 0.66, 0.2, 0.76, P.furShade, false);
      parts.chest = group(dog, 0, 0.72, 0.1);
      parts.chest.rotation.x = -0.3;
      box(parts.chest, 0, 0, 0, 0.56, 0.62, 0.46, P.fur);
      box(parts.chest, 0, 0.16, 0.2, 0.66, 0.42, 0.26, P.fur);
      parts.head = dogHead(dog, true, 0, 1.16, 0.26);
      parts.head.scale.setScalar(1.25);
      for (const side of [-1, 1]) {
        box(dog, side * 0.17, 0.34, 0.36, 0.17, 0.66, 0.17, P.fur);
        box(dog, side * 0.3, 0.09, 0.2, 0.2, 0.18, 0.4, P.fur);
      }
      parts.tail = group(dog, 0, 0.55, -0.45);
      box(parts.tail, 0, 0.2, -0.06, 0.18, 0.44, 0.18, P.fur);
      box(parts.tail, 0, 0.44, 0.08, 0.18, 0.18, 0.3, P.fur);
    }
    dog.scale.setScalar(1.12);
    return parts;
  }

  // ---------- 灯光 ----------
  const hemi = new THREE.HemisphereLight('#f2f0ff', '#2a2650', 2.0);
  const sun = new THREE.DirectionalLight('#d9d6ff', 1.7);
  sun.position.set(9, 13, 7);
  sun.target.position.set(4, 0, 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 40 });
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.04;
  const pointLights = [
    [new THREE.PointLight(P.mint, 5, 4.5, 2), 4.55, 1.7, 1.3],
    [new THREE.PointLight(P.yellow, 5, 4.5, 2), 2.75, 1.45, 0.9],
    [new THREE.PointLight(P.purple, 6, 6, 2), 4.5, 2.9, 0.8],
    [new THREE.PointLight(P.pink, 4, 5, 2), 8.6, 1.6, 3.0]
  ].map(([light, x, y, z]) => {
    light.position.set(x, y, z);
    light.userData.base = light.intensity;
    return light;
  });
  scene.add(hemi, sun, sun.target, ...pointLights);

  // ---------- 角色 ----------
  const actors = {
    code: buildPerson('code'),
    sleep: buildPerson('sleep'),
    balcony: buildPerson('balcony'),
    pet: buildPerson('pet')
  };
  actors.code.actor.position.set(4.55, 0, 2.0);
  actors.code.actor.rotation.y = Math.PI - 0.2;
  actors.sleep.actor.position.set(1.25, 1.02, 1.97);
  actors.sleep.actor.rotation.set(-Math.PI / 2, 0, 0);
  actors.balcony.actor.position.set(8.4, 0, 2.9);
  actors.balcony.actor.rotation.y = Math.PI / 2 + 0.3;
  actors.pet.actor.position.set(3.4, 0, 3.55);
  actors.pet.actor.rotation.y = Math.PI / 2;

  const dogs = { sleep: buildDog('sleep'), sit: buildDog('sit') };
  dogs.sleep.dog.position.set(2.85, 0.2, 4.05);
  dogs.sleep.dog.rotation.y = -0.5;

  const zTexture = texture(5, 5, (context) => {
    context.fillStyle = P.muted;
    context.fillRect(0, 0, 5, 1);
    context.fillRect(3, 1, 2, 1);
    context.fillRect(2, 2, 1, 1);
    context.fillRect(1, 3, 1, 1);
    context.fillRect(0, 4, 5, 1);
  });
  const heartTexture = texture(7, 6, (context) => {
    context.fillStyle = P.pink;
    [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]].forEach(([x, y, width]) => context.fillRect(x, y, width, 1));
  });

  function markers(map, count, x, y, z, stepX, stepY, size) {
    return Array.from({ length: count }, (_, index) => {
      const sprite = marker(room, map, size + index * 0.05);
      sprite.userData.base = [x + index * stepX, y + index * stepY, z];
      sprite.position.set(...sprite.userData.base);
      return sprite;
    });
  }
  const dogZs = markers(zTexture, 3, 3.0, 1.0, 4.3, 0.14, 0.3, 0.16);
  const personZs = markers(zTexture, 3, 1.65, 1.65, 0.75, 0.14, 0.3, 0.16);
  const hearts = markers(heartTexture, 3, 4.6, 1.45, 3.95, 0.16, 0.26, 0.2);

  function steamSprites(parent, x, y, z) {
    return [0, 1, 2].map(() => {
      const sprite = glow(parent, x, y, z, 0.14, P.text, 0.25);
      sprite.userData.base = y;
      return sprite;
    });
  }
  const deskSteam = steamSprites(room, 5.88, 1.28, 1.15);
  const mugSteam = steamSprites(actors.balcony.torso, -0.4, 0.46, 0.3);

  // ---------- 热点（可点击区域 + 图钉） ----------
  const pinTexture = texture(7, 9, (context) => {
    context.fillStyle = P.ink;
    context.fillRect(2, 0, 3, 1);
    context.fillRect(1, 1, 5, 1);
    context.fillRect(0, 2, 7, 3);
    context.fillRect(1, 5, 5, 1);
    context.fillRect(2, 6, 3, 1);
    context.fillRect(3, 7, 1, 2);
    context.fillStyle = P.mint;
    context.fillRect(2, 1, 3, 1);
    context.fillRect(1, 2, 5, 3);
    context.fillRect(2, 5, 3, 1);
    context.fillStyle = P.ink;
    context.fillRect(3, 3, 1, 1);
  });

  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const hotspotGroup = group(room);
  const hotspots = HOTSPOTS.map((spot) => {
    const hit = new THREE.Mesh(cube, hitMaterial);
    hit.position.set(...spot.center);
    hit.scale.set(...spot.size);
    hit.visible = false;
    hit.userData.id = spot.id;
    hotspotGroup.add(hit);

    const outline = new THREE.LineSegments(cubeEdges, new THREE.LineBasicMaterial({ color: P.mint, transparent: true, opacity: 0 }));
    outline.position.copy(hit.position);
    outline.scale.set(spot.size[0] + 0.08, spot.size[1] + 0.08, spot.size[2] + 0.08);
    hotspotGroup.add(outline);

    const pin = marker(room, pinTexture, 0.34);
    pin.position.set(spot.center[0], spot.center[1] + spot.size[1] / 2 + 0.34, spot.center[2]);
    pin.userData.baseY = pin.position.y;

    return { ...spot, hit, outline, pin };
  });

  // ---------- 状态 ----------
  const DOG_SPOTS = {
    balcony: [7.7, 0, 3.85, Math.PI / 2 + 0.2],
    pet: [4.5, 0, 3.95, 0.25]
  };
  let action = 'code';
  let period = 'night';
  let selected = null;
  let hovered = null;

  function refreshHotspotStyles() {
    hotspots.forEach((spot) => {
      const active = spot.id === selected || spot.id === hovered;
      const recommended = spot.period === period;
      spot.outline.material.opacity = active ? 1 : 0;
      spot.pin.material.opacity = active ? 1 : recommended ? 0.85 : 0.28;
      spot.pin.scale.setScalar(active ? 0.42 : 0.34);
    });
  }

  function setAction(next) {
    action = next;
    for (const key of Object.keys(actors)) actors[key].actor.visible = key === next;
    const dogAwake = Boolean(DOG_SPOTS[next]);
    dogs.sleep.dog.visible = !dogAwake;
    dogs.sit.dog.visible = dogAwake;
    const dogSpot = DOG_SPOTS[next];
    if (dogAwake) {
      dogs.sit.dog.position.set(dogSpot[0], dogSpot[1], dogSpot[2]);
      dogs.sit.dog.rotation.y = dogSpot[3];
    }
    const dogHotspot = hotspots.find((spot) => spot.id === 'dog');
    const dogPosition = dogAwake ? [dogSpot[0], 0.6, dogSpot[2]] : [2.85, 0.6, 4.05];
    dogHotspot.hit.position.set(...dogPosition);
    dogHotspot.outline.position.copy(dogHotspot.hit.position);
    dogHotspot.pin.position.set(dogPosition[0], 1.5, dogPosition[2]);
    dogHotspot.pin.userData.baseY = 1.5;

    duvet.position.y = next === 'sleep' ? 1.04 : 0.9;
    duvet.scale.y = next === 'sleep' ? 2.2 : 1;
    dogZs.forEach((sprite) => { sprite.visible = !dogAwake; });
    personZs.forEach((sprite) => { sprite.visible = next === 'sleep'; });
    hearts.forEach((sprite) => { sprite.visible = next === 'pet'; });
    renderer.shadowMap.needsUpdate = true;
    if (onAction) onAction(next, ACTIONS[next]);
    requestRender();
  }

  function setPeriod(next) {
    period = next;
    const config = PERIODS[next];
    renderer.setClearColor(config.clear, 1);
    hemi.color.set(config.hemiSky);
    hemi.groundColor.set(config.hemiGround);
    hemi.intensity = config.hemi;
    sun.color.set(config.sun);
    sun.intensity = config.sunPower;
    pointLights.forEach((light) => { light.intensity = light.userData.base * config.points; });
    glows.forEach((sprite) => { sprite.userData.periodOpacity = sprite.userData.baseOpacity * config.glow; });
    skylineMaterial.map = skylineTextures[next];
    skylineMaterial.needsUpdate = true;
    windowPanel.material.map = windowTextures[next];
    windowPanel.material.needsUpdate = true;
    ground.material.map = gridTextures[next];
    ground.material.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    refreshHotspotStyles();
    if (onPeriod) onPeriod(next);
    requestRender();
  }

  function focusHotspot(id) {
    selected = id;
    const spot = hotspots.find((item) => item.id === id);
    if (spot) {
      focusTarget.set(...spot.focus);
      view.zoomTarget = spot.zoom;
    } else {
      focusTarget.copy(lookAt);
      view.zoomTarget = 1;
    }
    refreshHotspotStyles();
    requestRender();
  }

  // ---------- 动画 ----------
  let lastCodeKey = -1;

  function updateClock() {
    const now = new Date();
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
    hourHand.rotation.z = -(hours / 12) * Math.PI * 2;
  }

  function floatSprites(sprites, time, speed, rise) {
    sprites.forEach((sprite, index) => {
      const phase = (time * speed + index / sprites.length) % 1;
      const [x, y, z] = sprite.userData.base;
      sprite.position.set(x + Math.sin(phase * 6 + index) * 0.04, y + phase * rise, z);
      sprite.material.opacity = Math.sin(phase * Math.PI) * 0.85;
    });
  }

  function animate(time) {
    const breathe = Math.sin(time * 1.6);

    const typed = Math.min(CODE_TOTAL, Math.floor((time * 16) % (CODE_TOTAL + 40)));
    const cursorOn = Math.floor(time * 2.5) % 2 === 0;
    const codeKey = typed * 2 + (cursorOn ? 1 : 0);
    if (codeKey !== lastCodeKey) {
      paintCode(typed, cursorOn);
      lastCodeKey = codeKey;
    }

    ledTexture.offset.x = (time * 0.04) % 1;
    fanMaterials.forEach((material, index) => material.color.set(CODE_COLORS[Math.floor(time * 2 + index) % CODE_COLORS.length]));
    serverLeds.forEach((material, index) => {
      material.color.set((Math.floor(time * 5) + index * 3) % 5 === 0 ? P.ink : (index % 2 ? P.mint : P.pink));
    });
    neonMaterial.color.set(Math.sin(time * 31) > 0.96 ? '#2a8f7c' : P.mint);
    updateClock();

    [deskSteam, mugSteam].forEach((sprites) => {
      sprites.forEach((sprite, index) => {
        const phase = (time * 0.35 + index / sprites.length) % 1;
        sprite.position.y = sprite.userData.base + phase * 0.45;
        sprite.scale.setScalar(0.1 + phase * 0.18);
        sprite.material.opacity = (1 - phase) * 0.28;
      });
    });

    dogs.sleep.chest.scale.y = 1 + breathe * 0.05;
    dogs.sit.tail.rotation.y = Math.sin(time * 9) * 0.5;
    dogs.sit.head.rotation.z = Math.sin(time * 1.4) * 0.1;
    floatSprites(dogZs, time, 0.25, 0.4);
    floatSprites(personZs, time, 0.25, 0.4);
    floatSprites(hearts, time, 0.4, 0.5);

    actors.code.hands.forEach((hand, index) => {
      hand.position.y = 0.02 + Math.sin(time * 13 + index * Math.PI) * 0.02;
    });
    actors.code.head.rotation.x = -0.05 + Math.sin(time * 0.8) * 0.02;
    actors.balcony.actor.rotation.y = Math.PI / 2 + 0.3 + Math.sin(time * 0.6) * 0.06;
    actors.pet.arm.rotation.x = -0.25 + Math.sin(time * 5) * 0.08;
    actors.pet.head.rotation.z = Math.sin(time * 1.2) * 0.06;
    if (action === 'sleep') duvet.scale.y = 2.2 + breathe * 0.05;

    hotspots.forEach((spot, index) => {
      spot.pin.position.y = spot.pin.userData.baseY + Math.sin(time * 2.2 + index) * 0.06;
    });

    glows.forEach((sprite) => {
      if (sprite.userData.periodOpacity !== undefined) sprite.material.opacity = sprite.userData.periodOpacity;
    });
  }

  // ---------- 镜头补间 ----------
  let easing = false;

  function stepCamera() {
    const moved = focus.distanceToSquared(focusTarget) > 1e-5 || Math.abs(view.zoom - view.zoomTarget) > 1e-4;
    if (!moved) {
      if (easing) {
        easing = false;
        focus.copy(focusTarget);
        view.zoom = view.zoomTarget;
        fit();
      }
      return false;
    }
    easing = true;
    focus.lerp(focusTarget, 0.14);
    view.zoom += (view.zoomTarget - view.zoom) * 0.14;
    fit();
    return true;
  }

  // ---------- 渲染循环 ----------
  let paused = false;
  let frameId = 0;
  let lastTime = 0;
  let lastPaint = 0;
  let elapsed = 0;
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionPreference.matches;

  function isAnimating() {
    return !paused && !reducedMotion;
  }

  function requestRender() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(render);
  }

  function render(now) {
    frameId = 0;
    if (document.hidden) {
      lastTime = 0;
      return;
    }
    const cameraMoving = stepCamera();
    if (isAnimating() && !cameraMoving && now - lastPaint < 1000 / 30) {
      requestRender();
      return;
    }
    if (isAnimating() && lastTime) elapsed += Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    lastPaint = now;
    animate(elapsed);
    renderer.render(scene, camera);
    if (isAnimating() || cameraMoving) requestRender();
  }

  // ---------- 交互 ----------
  let pixelated = true;

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const step = pixelated ? Math.max(1, Math.round(height / 300)) : 1;
    renderer.setSize(Math.max(1, Math.round(width / step)), Math.max(1, Math.round(height / step)), false);
    canvas.style.imageRendering = pixelated ? 'pixelated' : 'auto';
    placeCamera();
    requestRender();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hotspots.map((spot) => spot.hit), false)[0];
    return hit ? hit.object.userData.id : null;
  }

  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, y: event.clientY, azimuth: view.azimuth, elevation: view.elevation, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 5) drag.moved = true;
      if (drag.moved) {
        view.azimuth = Math.min(Math.PI / 4 + 0.7, Math.max(Math.PI / 4 - 0.7, drag.azimuth - dx * 0.006));
        view.elevation = Math.min(0.95, Math.max(0.35, drag.elevation + dy * 0.004));
        placeCamera();
        requestRender();
      }
      return;
    }
    const id = pick(event);
    if (id !== hovered) {
      hovered = id;
      canvas.style.cursor = id ? 'pointer' : 'grab';
      refreshHotspotStyles();
      if (onHover) onHover(id);
      requestRender();
    }
  });
  const endDrag = (event) => {
    if (drag && !drag.moved) {
      const id = pick(event);
      if (id) {
        focusHotspot(id);
        if (onSelect) onSelect(id);
      } else if (selected) {
        focusHotspot(null);
        if (onSelect) onSelect(null);
      }
    }
    drag = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => {
    if (hovered) {
      hovered = null;
      refreshHotspotStyles();
      if (onHover) onHover(null);
      requestRender();
    }
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    view.zoomTarget = Math.min(2.4, Math.max(0.8, view.zoomTarget - event.deltaY * 0.001));
    selected = null;
    refreshHotspotStyles();
    requestRender();
  }, { passive: false });

  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    requestRender();
  });
  new ResizeObserver(resize).observe(stage);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    cancelAnimationFrame(frameId);
    frameId = 0;
    message.textContent = '图形渲染暂时中断，请刷新页面重新打开房间。';
    message.hidden = false;
  });

  placeCamera();
  setPeriod('night');
  setAction('code');
  resize();
  renderer.shadowMap.needsUpdate = true;
  animate(0);
  renderer.render(scene, camera);
  message.hidden = true;
  requestRender();

  return {
    hotspots: hotspots.map((spot) => ({ id: spot.id, label: spot.label, period: spot.period })),
    setAction,
    setPeriod,
    focusHotspot,
    getPeriod: () => period,
    getAction: () => action,
    setPixelated(value) {
      pixelated = value;
      resize();
    },
    setInsets(value) {
      insets.right = value.right || 0;
      insets.bottom = value.bottom || 0;
      fit();
      requestRender();
    },
    setPaused(value) {
      paused = value;
      lastTime = 0;
      requestRender();
    },
    isReducedMotion: () => reducedMotion
  };
}
