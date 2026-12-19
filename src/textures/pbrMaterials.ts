import * as THREE from 'three';

export interface WalnutPBRSet {
  longGrainMap: THREE.CanvasTexture;
  endGrainMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates high-resolution procedural PBR maps (Albedo, End-Grain, Bump, Roughness)
 * for oiled American Walnut — zero external texture downloads, instant 60fps load.
 */
export function createWalnutPBR(): WalnutPBRSet {
  const W = 1024;
  const H = 512;

  // 1. Long-grain Albedo
  const cAlb = document.createElement('canvas');
  cAlb.width = W;
  cAlb.height = H;
  const g = cAlb.getContext('2d')!;

  const baseGrad = g.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, '#6B452B');
  baseGrad.addColorStop(0.5, '#593721');
  baseGrad.addColorStop(1, '#4C2E1B');
  g.fillStyle = baseGrad;
  g.fillRect(0, 0, W, H);

  // Cathedral organic walnut rings
  for (let i = 0; i < 120; i++) {
    const y0 = (i / 120) * H;
    const amp = 4 + Math.sin(i * 0.45) * 14;
    const freq = 0.0045 + (i % 7) * 0.0012;
    const phase = i * 0.68;
    g.strokeStyle = i % 3 === 0 ? 'rgba(34, 17, 8, 0.34)' : 'rgba(146, 98, 58, 0.22)';
    g.lineWidth = 1.1 + (i % 4) * 0.8;
    g.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = y0 + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.38 - i) * 5;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  // Open walnut wood pores
  g.fillStyle = 'rgba(24, 11, 5, 0.28)';
  for (let p = 0; p < 700; p++) {
    const px = (p * 239.3) % W;
    const py = (p * 87.7) % H;
    g.fillRect(px, py, 8 + (p % 18), 1.2);
  }

  // 2. End-grain Albedo (for Dovetail Joint pins/tails contrast!)
  const cEnd = document.createElement('canvas');
  cEnd.width = 256;
  cEnd.height = 256;
  const ge = cEnd.getContext('2d')!;
  ge.fillStyle = '#3C2213';
  ge.fillRect(0, 0, 256, 256);
  for (let r = 10; r < 240; r += 9) {
    ge.strokeStyle = r % 2 === 0 ? 'rgba(20, 9, 4, 0.42)' : 'rgba(116, 74, 42, 0.24)';
    ge.lineWidth = 2.4;
    ge.beginPath();
    ge.arc(128, 220, r, Math.PI * 1.05, Math.PI * 1.95);
    ge.stroke();
  }

  // 3. Bump / Micro-grain height map
  const cBump = document.createElement('canvas');
  cBump.width = W;
  cBump.height = H;
  const gb = cBump.getContext('2d')!;
  gb.fillStyle = '#808080';
  gb.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    gb.strokeStyle = i % 2 === 0 ? 'rgba(40,40,40,0.28)' : 'rgba(220,220,220,0.16)';
    gb.lineWidth = 1.4;
    gb.beginPath();
    const y0 = (i / 160) * H;
    for (let x = 0; x <= W; x += 16) {
      const y = y0 + Math.sin(x * 0.007 + i) * 7;
      if (x === 0) gb.moveTo(x, y);
      else gb.lineTo(x, y);
    }
    gb.stroke();
  }

  // 4. Roughness map (satin hand-rubbed Danish oil finish: ~0.46–0.64)
  const cRough = document.createElement('canvas');
  cRough.width = 512;
  cRough.height = 256;
  const gr = cRough.getContext('2d')!;
  gr.fillStyle = '#8A8A8A';
  gr.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 80; i++) {
    gr.fillStyle = i % 2 === 0 ? 'rgba(110,110,110,0.35)' : 'rgba(165,165,165,0.25)';
    gr.fillRect(0, (i / 80) * 256, 512, 3);
  }

  const configure = (c: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    longGrainMap: configure(cAlb, true),
    endGrainMap: configure(cEnd, true),
    bumpMap: configure(cBump, false),
    roughnessMap: configure(cRough, false),
  };
}

/**
 * Generates crisp pure-art Bauhaus / Swiss geometric 512x512 album cover textures
 * (zero text on covers) + subtle archival matte cardstock texture.
 */
export function createCoverCanvas(style: string, seed = 0): HTMLCanvasElement {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;

  // Matte archival cream-white sleeve border (like classic Swiss pressings)
  g.fillStyle = '#EFECE4';
  g.fillRect(0, 0, S, S);

  const pad = 26;
  const iw = S - pad * 2;
  g.save();
  g.beginPath();
  g.rect(pad, pad, iw, iw);
  g.clip();

  if (style === 'kane') {
    // Bauhaus Vermilion, Cobalt, Jet Black & Ochre geometric composition
    g.fillStyle = '#ECE9E1';
    g.fillRect(pad, pad, iw, iw);

    g.fillStyle = '#E03C1F';
    g.beginPath();
    g.moveTo(pad, pad);
    g.lineTo(pad + iw * 0.52, pad + iw * 0.2);
    g.lineTo(pad + iw * 0.22, pad + iw * 0.62);
    g.closePath();
    g.fill();

    g.fillStyle = '#1E4E9E';
    g.beginPath();
    g.moveTo(pad + iw * 0.48, pad + iw * 0.16);
    g.lineTo(pad + iw, pad + iw * 0.34);
    g.lineTo(pad + iw * 0.72, pad + iw * 0.64);
    g.closePath();
    g.fill();

    g.fillStyle = '#141416';
    g.fillRect(pad + iw * 0.14, pad + iw * 0.44, iw * 0.36, iw * 0.42);

    g.fillStyle = '#E09A1F';
    g.beginPath();
    g.arc(pad + iw * 0.64, pad + iw * 0.78, iw * 0.24, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#FF4D00';
    g.beginPath();
    g.arc(pad + iw * 0.78, pad + iw * 0.22, iw * 0.11, 0, Math.PI * 2);
    g.fill();
  } else if (style === 'pain') {
    // Vermilion & International Klein Blue concentric acoustic shockwaves
    g.fillStyle = '#DF3112';
    g.fillRect(pad, pad, iw, iw);
    g.fillStyle = '#0047AB';
    g.beginPath();
    g.moveTo(pad, pad + iw * 0.64);
    g.lineTo(pad + iw, pad + iw * 0.42);
    g.lineTo(pad + iw, pad + iw);
    g.lineTo(pad, pad + iw);
    g.closePath();
    g.fill();

    for (let r = 24; r <= 240; r += 26) {
      g.strokeStyle = 'rgba(247, 245, 240, 0.42)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(pad + iw * 0.68, pad + iw * 0.42, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#F7F5F0';
    g.beginPath();
    g.arc(pad + iw * 0.68, pad + iw * 0.42, 11, 0, Math.PI * 2);
    g.fill();
  } else if (style === 'consciousness') {
    g.fillStyle = '#0047AB';
    g.fillRect(pad, pad, iw, iw);
    const halo = g.createRadialGradient(S * 0.44, S * 0.52, 10, S * 0.44, S * 0.52, 130);
    halo.addColorStop(0, '#F5C400');
    halo.addColorStop(0.55, 'rgba(245, 196, 0, 0.35)');
    halo.addColorStop(1, 'transparent');
    g.fillStyle = halo;
    g.fillRect(pad, pad, iw, iw);
    g.fillStyle = '#0B1324';
    g.beginPath();
    g.arc(S * 0.59, S * 0.52, 106, 0, Math.PI * 2);
    g.fill();
  } else if (style === 'renaissance') {
    g.fillStyle = '#183C2B';
    g.fillRect(pad, pad, iw, iw);
    g.fillStyle = '#EBAC22';
    g.beginPath();
    g.arc(S * 0.54, S * 0.64, 152, Math.PI, 0);
    g.lineTo(S * 0.54 + 152, pad + iw);
    g.lineTo(S * 0.54 - 152, pad + iw);
    g.closePath();
    g.fill();
    g.fillStyle = '#F2EFE6';
    g.fillRect(pad + 36, pad + 36, 72, iw - 72);
  } else if (style === 'quantum') {
    g.fillStyle = '#131316';
    g.fillRect(pad, pad, iw, iw);
    for (let i = 0; i < 20; i++) {
      g.strokeStyle = i % 3 === 0 ? '#FF4D00' : i % 3 === 1 ? '#0047AB' : 'rgba(242,240,234,0.45)';
      g.lineWidth = i % 3 === 0 ? 3.2 : 1.8;
      g.beginPath();
      const yBase = pad + 30 + i * 21;
      for (let x = pad; x <= pad + iw; x += 8) {
        const y = yBase + Math.sin(x * 0.02 + i * 0.45) * 20;
        if (x === pad) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  } else {
    // Stoicism or procedural deterministic Swiss color-block for episodes 07..100+
    const palettes = [
      ['#F2F0E8', '#141416', '#FF4D00'],
      ['#162A4A', '#E6B325', '#EFECE4'],
      ['#2E3D2F', '#D94B2B', '#F0ECE2'],
      ['#18181B', '#0047AB', '#F5C400'],
    ];
    const pal = palettes[seed % palettes.length];
    g.fillStyle = pal[0];
    g.fillRect(pad, pad, iw, iw);
    for (let col = 0; col < 4; col++) {
      g.fillStyle = col === 2 ? pal[2] : pal[1];
      g.fillRect(pad + 42 + col * 100, pad + 48, 48, iw - 96);
    }
  }
  g.restore();

  // Subtle archival paper grain across entire jacket
  for (let i = 0; i < 1800; i++) {
    const x = (i * 197.3) % S;
    const y = (i * 131.7) % S;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
    g.fillRect(x, y, 2, 2);
  }
  return c;
}

export function createCoverTexture(style: string, seed = 0): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(createCoverCanvas(style, seed));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Creates a crisp matte plastic divider tab texture with Helvetica category label */
export function createDividerTabTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#E5E2D9';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#18181A';
  g.font = '700 42px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(label.toUpperCase(), 38, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
