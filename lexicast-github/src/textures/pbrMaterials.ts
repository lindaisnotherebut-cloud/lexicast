import * as THREE from 'three';

export interface WalnutPBRSet {
  longGrainMap: THREE.Texture;
  endGrainMap: THREE.Texture;
  bumpMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  normalMap?: THREE.Texture;
  aoMap?: THREE.Texture;
  feltNormalMap?: THREE.Texture;
  paperNormalMap?: THREE.Texture;
  isPhotoPBR?: boolean;
}

/**
 * Locally bundled Poly Haven CC0-1.0 (Public Domain, commercial-safe) 2K PBR maps
 * & Studio HDRI stored directly inside public/textures/ for 100% offline/CDN-proof fidelity.
 */
export const POLY_HAVEN_ASSETS = {
  walnutDiff: './textures/walnut_diff.jpg',
  walnutNor: './textures/walnut_nor.jpg',
  walnutRough: './textures/walnut_rough.jpg',
  walnutAo: './textures/walnut_ao.jpg',
  feltNor: './textures/felt_nor.jpg',
  paperNor: './textures/paper_nor.jpg',
  studioHdri: './textures/studio.hdr',
} as const;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Instant zero-latency procedural American walnut fallback while 2K local maps upload to GPU */
export function createWalnutPBR(): WalnutPBRSet {
  const W = 1024;
  const H = 512;
  const rand = mulberry32(4219);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = '#533522';
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#7E7E7E';
  rCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 320; i++) {
    const y0 = (i / 320) * H;
    const thickness = 0.7 + rand() * 3.0;
    const isDark = rand() > 0.4;
    const alpha = 0.08 + rand() * 0.2;
    const phase = rand() * Math.PI * 2;
    const freq = 0.002 + rand() * 0.005;
    const amp = 1.6 + rand() * 5.5;

    ctx.beginPath();
    bCtx.beginPath();
    rCtx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) {
        ctx.moveTo(x, y);
        bCtx.moveTo(x, y);
        rCtx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
        rCtx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = isDark ? `rgba(28, 16, 9, ${alpha})` : `rgba(116, 78, 50, ${alpha * 0.85})`;
    ctx.lineWidth = thickness;
    ctx.stroke();

    bCtx.strokeStyle = isDark ? `rgba(52,52,52,${alpha})` : `rgba(165,165,165,${alpha * 0.6})`;
    bCtx.lineWidth = thickness;
    bCtx.stroke();

    rCtx.strokeStyle = isDark ? `rgba(170,170,170,${alpha})` : `rgba(105,105,105,${alpha * 0.7})`;
    rCtx.lineWidth = thickness;
    rCtx.stroke();
  }

  const endCanvas = document.createElement('canvas');
  endCanvas.width = 256;
  endCanvas.height = 256;
  const eCtx = endCanvas.getContext('2d')!;
  eCtx.fillStyle = '#331E12';
  eCtx.fillRect(0, 0, 256, 256);
  for (let r = 8; r < 240; r += 6) {
    eCtx.beginPath();
    eCtx.arc(128, 260, r, Math.PI, Math.PI * 2);
    eCtx.strokeStyle = r % 12 === 0 ? 'rgba(20,10,5,0.45)' : 'rgba(84,54,35,0.22)';
    eCtx.lineWidth = 2.2;
    eCtx.stroke();
  }

  const configure = (c: HTMLCanvasElement, isColor = false) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  return {
    longGrainMap: configure(colorCanvas, true),
    endGrainMap: configure(endCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false),
    isPhotoPBR: false,
  };
}

/**
 * Loads locally bundled Poly Haven CC0 2K Walnut Veneer PBR maps, Wool Boucle felt normal,
 * and Rough Linen cardstock paper normal. Rotates wood grain 90 deg for authentic horizontal joinery.
 */
export function loadPolyHavenPBR(
  onUpgrade: (partial: Partial<WalnutPBRSet>) => void
): () => void {
  let cancelled = false;
  const loader = new THREE.TextureLoader();
  const loadedTextures: THREE.Texture[] = [];

  const configure = (tex: THREE.Texture, isColor = false, repeatX = 1.1, repeatY = 1.5, rotateWood = true) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (rotateWood) {
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI / 2;
    }
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    loadedTextures.push(tex);
    return tex;
  };

  const loadOne = (url: string) =>
    new Promise<THREE.Texture>((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });

  Promise.all([
    loadOne(POLY_HAVEN_ASSETS.walnutDiff),
    loadOne(POLY_HAVEN_ASSETS.walnutNor),
    loadOne(POLY_HAVEN_ASSETS.walnutRough),
    loadOne(POLY_HAVEN_ASSETS.walnutAo),
  ])
    .then(([diff, nor, rough, ao]) => {
      if (cancelled) {
        [diff, nor, rough, ao].forEach((t) => t.dispose());
        return;
      }
      const longGrainMap = configure(diff, true, 1.0, 1.35, true);
      const normalMap = configure(nor, false, 1.0, 1.35, true);
      const roughnessMap = configure(rough, false, 1.0, 1.35, true);
      const aoMap = configure(ao, false, 1.0, 1.35, true);

      const endGrainMap = diff.clone();
      endGrainMap.wrapS = THREE.RepeatWrapping;
      endGrainMap.wrapT = THREE.RepeatWrapping;
      endGrainMap.repeat.set(3.2, 3.2);
      endGrainMap.colorSpace = THREE.SRGBColorSpace;
      endGrainMap.needsUpdate = true;
      loadedTextures.push(endGrainMap);

      onUpgrade({
        longGrainMap,
        endGrainMap,
        normalMap,
        roughnessMap,
        aoMap,
        isPhotoPBR: true,
      });
    })
    .catch(() => {});

  loadOne(POLY_HAVEN_ASSETS.feltNor)
    .then((feltNor) => {
      if (cancelled) {
        feltNor.dispose();
        return;
      }
      onUpgrade({ feltNormalMap: configure(feltNor, false, 3.2, 3.2, false) });
    })
    .catch(() => {});

  loadOne(POLY_HAVEN_ASSETS.paperNor)
    .then((paperNor) => {
      if (cancelled) {
        paperNor.dispose();
        return;
      }
      onUpgrade({ paperNormalMap: configure(paperNor, false, 2.6, 2.6, false) });
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    loadedTextures.forEach((t) => t.dispose());
  };
}

/**
 * Generates tactile, fine-art risograph/screenprint geometric vinyl jacket covers
 * with archival museum cardstock border, organic paper tooth, subtle ink texture,
 * and delicate edge wear — matching the museum print quality of the reference mockup.
 */
export function createCoverCanvas(style: string, seed = 1): HTMLCanvasElement {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(seed * 97 + 13);

  // Warm museum archival cardstock base
  ctx.fillStyle = '#EFEADF';
  ctx.fillRect(0, 0, S, S);

  // Subtle paper fibers on border
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(120, 108, 92, 0.045)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(rand() * S, rand() * S, 1.5 + rand() * 3, 1 + rand() * 1.5);
  }

  // Inner fine-art print area with crisp museum margin
  const M = 56;
  const W = S - M * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(M, M, W, W);
  ctx.clip();

  // Warm paper ground inside artwork
  ctx.fillStyle = '#F2EDE1';
  ctx.fillRect(M, M, W, W);

  if (style === 'kane') {
    // Museum Bauhaus composition directly inspired by the archival reference mockup
    const red = '#D54026';
    const cobalt = '#1F4B7A';
    const ochre = '#E4A82E';
    const ink = '#1B222C';
    const cream = '#EFEAE0';

    // Top-right cobalt diagonal wedge + ochre right field
    ctx.fillStyle = ochre;
    ctx.fillRect(M + W * 0.50, M, W * 0.50, W);

    ctx.fillStyle = cobalt;
    ctx.beginPath();
    ctx.moveTo(M + W * 0.46, M);
    ctx.lineTo(M + W, M);
    ctx.lineTo(M + W * 0.56, M + W * 0.56);
    ctx.closePath();
    ctx.fill();

    // Large upper-left vermilion circle
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.arc(M + W * 0.25, M + W * 0.34, W * 0.27, 0, Math.PI * 2);
    ctx.fill();

    // Central overlapping concentric archival rings (ochre -> cream -> cobalt/red)
    const cx = M + W * 0.50;
    const cy = M + W * 0.64;

    ctx.fillStyle = ochre;
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Bottom-left cobalt geometric accent
    ctx.fillStyle = cobalt;
    ctx.beginPath();
    ctx.moveTo(M, M + W * 0.58);
    ctx.lineTo(M + W * 0.28, M + W);
    ctx.lineTo(M, M + W);
    ctx.closePath();
    ctx.fill();

    // Lower-right vermilion quarter arc
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, W * 0.34, 0.15, Math.PI * 0.85);
    ctx.closePath();
    ctx.fill();

    // Center charcoal & cobalt core disc
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Crisp vertical cobalt architectural pillar intersecting center
    ctx.fillStyle = cobalt;
    ctx.fillRect(M + W * 0.45, M + W * 0.04, W * 0.085, W * 0.48);

    // Lower-right dark structural triangle
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(M + W * 0.72, M + W);
    ctx.lineTo(M + W, M + W * 0.62);
    ctx.lineTo(M + W, M + W);
    ctx.closePath();
    ctx.fill();

    // Cream geometric wedge for Swiss negative space balance
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.moveTo(M + W * 0.54, M + W * 0.54);
    ctx.lineTo(M + W * 0.94, M + W * 0.28);
    ctx.lineTo(M + W * 0.82, M + W * 0.64);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'pain') {
    // Concentric vermilion-on-indigo optical rings (matches Search View reference!)
    ctx.fillStyle = '#4B52C4';
    ctx.fillRect(M, M, W, W);
    const cx = M + W * 0.50;
    const cy = M + W * 0.56;
    for (let r = W * 0.64; r > 22; r -= 24) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#EE4C2C';
      ctx.lineWidth = 11;
      ctx.stroke();
    }
  } else if (style === 'stoic') {
    ctx.fillStyle = '#26382E';
    ctx.fillRect(M, M, W, W);
    ctx.fillStyle = '#E5DFCE';
    ctx.beginPath();
    ctx.arc(M + W * 0.5, M + W * 0.5, W * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C84B2A';
    ctx.fillRect(M + W * 0.45, M + W * 0.16, W * 0.10, W * 0.68);
  } else if (style === 'quantum') {
    ctx.fillStyle = '#181A20';
    ctx.fillRect(M, M, W, W);
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#E85D2A' : '#E6DFD1';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(M + W * 0.5, M + W * 0.5, W * 0.42, W * 0.14, (i * Math.PI) / 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (style === 'cinema') {
    ctx.fillStyle = '#EFE9DC';
    ctx.fillRect(M, M, W, W);
    ctx.fillStyle = '#1F4B7A';
    ctx.fillRect(M, M, W * 0.48, W);
    ctx.fillStyle = '#E4A82E';
    ctx.beginPath();
    ctx.arc(M + W * 0.58, M + W * 0.48, W * 0.30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D54026';
    ctx.fillRect(M + W * 0.22, M + W * 0.66, W * 0.58, W * 0.16);
  } else {
    // History / Archival Swiss grid
    ctx.fillStyle = '#D44225';
    ctx.fillRect(M, M, W, W * 0.52);
    ctx.fillStyle = '#1B222C';
    ctx.fillRect(M, M + W * 0.52, W * 0.52, W * 0.48);
    ctx.fillStyle = '#E4A82E';
    ctx.beginPath();
    ctx.arc(M + W * 0.72, M + W * 0.74, W * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Risograph ink micro-grain over artwork (eliminates sterile digital flat look)
  for (let i = 0; i < 4200; i++) {
    const x = M + rand() * W;
    const y = M + rand() * W;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(24, 18, 14, 0.055)' : 'rgba(255, 250, 240, 0.065)';
    ctx.fillRect(x, y, 1.5 + rand() * 2.2, 1.5 + rand() * 2.2);
  }

  // Subtle archival print plate inner hairline
  ctx.strokeStyle = 'rgba(20, 18, 15, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(M + 1, M + 1, W - 2, W - 2);
  ctx.restore();

  // Gentle paper edge vignette (tactile cardstock depth at edges)
  const vig = ctx.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(42, 30, 18, 0.10)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, S, S);

  // Subtle top/edge cardstock wear crease
  ctx.strokeStyle = 'rgba(85, 70, 52, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, S - 4, S - 4);

  return c;
}

export function createCoverTexture(style: string, seed = 1): THREE.CanvasTexture {
  const c = createCoverCanvas(style, seed);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Tactile Archival Manila Kraft Divider Tab Texture */
export function createDividerTabTexture(label: string): THREE.CanvasTexture {
  const W = 512;
  const H = 144;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(label.length * 31 + 7);

  ctx.fillStyle = '#D6C8AE';
  ctx.fillRect(0, 0, W, H);

  // Subtle kraft cardstock fiber speckles
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 74, 52, 0.08)' : 'rgba(255, 250, 238, 0.12)';
    ctx.fillRect(rand() * W, rand() * H, 2 + rand() * 4, 1.2);
  }

  ctx.fillStyle = '#24201B';
  ctx.font = '700 44px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), W / 2, H / 2 + 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
