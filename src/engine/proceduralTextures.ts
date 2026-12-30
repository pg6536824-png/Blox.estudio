import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

let maxAnisotropy = 8;

export function setTextureMaxAnisotropy(val: number): void {
  maxAnisotropy = Math.max(1, val);
  textureCache.forEach((tex) => {
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
  });
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function getProceduralTexture(
  kind:
    | 'studs'
    | 'baseplate_grid'
    | 'brick'
    | 'wood'
    | 'planks'
    | 'concrete'
    | 'granite'
    | 'diamond'
    | 'grass'
    | 'sand'
    | 'ice'
    | 'fabric'
    | 'cobble'
    | 'slate'
    | 'spawn_decal'
    | 'road',
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const key = `${kind}:${repeatX.toFixed(1)}:${repeatY.toFixed(1)}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const isHiRes = kind === 'baseplate_grid' || kind === 'spawn_decal';
  const size = isHiRes ? 512 : 256;
  const [canvas, ctx] = createCanvas(size);

  if (kind === 'studs') {
    ctx.fillStyle = '#e8eaee';
    ctx.fillRect(0, 0, 256, 256);
    const cells = 4;
    const step = 256 / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const cx = x * step + step / 2;
        const cy = y * step + step / 2;
        // subtle grid seam
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x * step, y * step, step, step);
        // stud shadow
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.arc(cx + 2, cy + 2, step * 0.3, 0, Math.PI * 2);
        ctx.fill();
        // stud body
        const grad = ctx.createRadialGradient(
          cx - step * 0.08,
          cy - step * 0.08,
          2,
          cx,
          cy,
          step * 0.32,
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(1, '#cfd4dc');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, step * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'baseplate_grid') {
    // Classic Roblox Studio checkerboard baseplate: 2x2 tiles per repeat (8x8 studs total),
    // each tile subdivided into 4x4 crisp 1x1 studs matching the reference photo.
    const tileSize = size / 2; // 256px per 4x4-stud checkerboard square
    const studStep = tileSize / 4; // 64px per 1x1 stud

    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const isLight = (tx + ty) % 2 === 1;
        const ox = tx * tileSize;
        const oy = ty * tileSize;

        // Checkerboard tile base color
        ctx.fillStyle = isLight ? '#6a6b6e' : '#4f5053';
        ctx.fillRect(ox, oy, tileSize, tileSize);

        // Subtle inner 4x4 stud grid inside each tile
        for (let sy = 0; sy < 4; sy++) {
          for (let sx = 0; sx < 4; sx++) {
            const x = ox + sx * studStep;
            const y = oy + sy * studStep;

            // Slight inner face tint for subtle tactile variation
            ctx.fillStyle = isLight ? '#6e7073' : '#535457';
            ctx.fillRect(x + 3, y + 3, studStep - 6, studStep - 6);

            // Soft recessed stud groove / square outline
            ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, studStep - 2, studStep - 2);

            // Subtle inner highlight bevel on top-left
            ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + 3, y + studStep - 3);
            ctx.lineTo(x + 3, y + 3);
            ctx.lineTo(x + studStep - 3, y + 3);
            ctx.stroke();

            // Subtle circular stud ring inside each cell
            const cx = x + studStep / 2;
            const cy = y + studStep / 2;
            ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.03)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, studStep * 0.28, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Clean border separating checkerboard tiles
        ctx.strokeStyle = 'rgba(28, 29, 32, 0.55)';
        ctx.lineWidth = 4;
        ctx.strokeRect(ox + 2, oy + 2, tileSize - 4, tileSize - 4);
      }
    }
  } else if (kind === 'brick') {
    ctx.fillStyle = '#c8c0b8';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 8;
    const cols = 4;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const shade = 205 + ((r * 17 + c * 31) % 38);
        ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.88)}, ${Math.round(shade * 0.84)})`;
        ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#e5d5c5';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) {
      const y = i * 4;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(90,55,25,0.14)' : 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.04 + i * 0.6) * 3);
      }
      ctx.lineTo(256, y + 3);
      ctx.lineTo(0, y + 3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'planks') {
    ctx.fillStyle = '#e2d1bc';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) {
      const shade = 225 + (r % 2) * 14;
      ctx.fillStyle = `rgb(${shade}, ${shade - 10}, ${shade - 22})`;
      ctx.fillRect(0, r * 64 + 2, 256, 60);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, r * 64, 256, 3);
      const joint = r % 2 === 0 ? 128 : 64;
      ctx.fillRect(joint, r * 64, 3, 64);
      ctx.fillStyle = 'rgba(80,50,20,0.12)';
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(0, r * 64 + 8 + g * 8, 256, 1.5);
      }
    }
  } else if (kind === 'concrete' || kind === 'slate') {
    ctx.fillStyle = '#d4d7dc';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const v = 180 + (i % 55);
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
      ctx.fillRect(x, y, 3 + (i % 3), 3 + (i % 3));
    }
  } else if (kind === 'granite') {
    ctx.fillStyle = '#c9c7c3';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      const dark = i % 3 === 0;
      ctx.fillStyle = dark ? 'rgba(40,38,36,0.35)' : 'rgba(255,255,255,0.28)';
      ctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 2));
    }
  } else if (kind === 'diamond') {
    ctx.fillStyle = '#b9c0c9';
    ctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        ctx.save();
        ctx.translate(x + step / 2, y + step / 2);
        ctx.rotate((x + y) % (step * 2) === 0 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(-3, -10, 6, 20);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(-1, -10, 4, 20);
        ctx.restore();
      }
    }
  } else if (kind === 'grass') {
    ctx.fillStyle = '#cfe0c8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 41) % 256;
      const y = (i * 89) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(60,115,45,0.22)' : 'rgba(220,255,190,0.26)';
      ctx.fillRect(x, y, 2, 6);
    }
  } else if (kind === 'sand') {
    ctx.fillStyle = '#f2e8d4';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = 'rgba(180,150,100,0.12)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.05 + y * 0.1) * 3);
      }
      ctx.lineTo(256, y + 4);
      ctx.lineTo(0, y + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'ice') {
    ctx.fillStyle = '#e5f5ff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo((i * 47) % 256, 0);
      ctx.lineTo((i * 83) % 256, 256);
      ctx.stroke();
    }
  } else if (kind === 'fabric') {
    ctx.fillStyle = '#dfdfdf';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(x, y, 7, 7);
      }
    }
  } else if (kind === 'cobble') {
    ctx.fillStyle = '#807e7a';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const jx = ((x * 13 + y * 7) % 5) - 2;
        const jy = ((x * 19 + y * 11) % 5) - 2;
        const shade = 195 + ((x * 23 + y * 17) % 45);
        ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
        ctx.beginPath();
        ctx.roundRect(x * 32 + 3 + jx, y * 32 + 3 + jy, 26, 26, 6);
        ctx.fill();
      }
    }
  } else if (kind === 'spawn_decal') {
    // Classic Roblox Studio SpawnLocation top: clean light-gray plate with iconic
    // black curved-ray sun / compass starburst around a hollow center circle.
    ctx.fillStyle = '#d4d6d9';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size / 2);

    const innerR = size * 0.165;
    const outerR = size * 0.43;

    // 8 curved pinwheel / sun rays radiating from the central ring
    ctx.fillStyle = '#141517';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      // Start at the left edge of the ray base on the ring
      ctx.moveTo(-size * 0.055, -innerR * 0.96);
      // Sweep outer convex curve to sharp tip
      ctx.quadraticCurveTo(size * 0.04, -outerR * 0.68, size * 0.16, -outerR);
      // Sweep inner concave curve back to the right edge of the ray base
      ctx.quadraticCurveTo(size * 0.085, -outerR * 0.62, size * 0.072, -innerR * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Crisp central black ring framing the open light-gray center
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#d4d6d9';
    ctx.fill();
    ctx.lineWidth = size * 0.024;
    ctx.strokeStyle = '#141517';
    ctx.stroke();

    ctx.restore();
  } else if (kind === 'road') {
    ctx.fillStyle = '#383c42';
    ctx.fillRect(0, 0, 256, 256);
    // side curbs
    ctx.fillStyle = '#9aa0a8';
    ctx.fillRect(0, 0, 18, 256);
    ctx.fillRect(238, 0, 18, 256);
    // dashed yellow center line
    ctx.fillStyle = '#f2c230';
    for (let y = 16; y < 256; y += 64) {
      ctx.fillRect(123, y, 10, 36);
    }
  }

  const tex = finalizeTexture(canvas, repeatX, repeatY, true);
  textureCache.set(key, tex);
  return tex;
}

export function createSkyGradientTexture(
  preset: 'day' | 'sunset' | 'night' | 'cyber' | 'cloudy' | 'neon_city',
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (preset === 'sunset') {
    grad.addColorStop(0, '#2a3c6b');
    grad.addColorStop(0.35, '#8c5377');
    grad.addColorStop(0.55, '#f08a5d');
    grad.addColorStop(0.7, '#ffd384');
    grad.addColorStop(1, '#59424f');
  } else if (preset === 'night') {
    grad.addColorStop(0, '#070b18');
    grad.addColorStop(0.45, '#121d3b');
    grad.addColorStop(0.65, '#1c2b52');
    grad.addColorStop(1, '#0a0f1f');
  } else if (preset === 'cyber' || preset === 'neon_city') {
    grad.addColorStop(0, '#0f0c29');
    grad.addColorStop(0.45, '#302b63');
    grad.addColorStop(0.68, '#5e3c78');
    grad.addColorStop(1, '#1a1a2e');
  } else if (preset === 'cloudy') {
    grad.addColorStop(0, '#6a829e');
    grad.addColorStop(0.48, '#a7b8c9');
    grad.addColorStop(0.68, '#d4dde6');
    grad.addColorStop(1, '#8c99a6');
  } else {
    // Classic bright Roblox Studio daytime sky fading cleanly toward horizon
    grad.addColorStop(0, '#58a6e5');
    grad.addColorStop(0.38, '#87c9f4');
    grad.addColorStop(0.62, '#c0e5fb');
    grad.addColorStop(0.75, '#dcf1fd');
    grad.addColorStop(1, '#c4e4f7');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle stars at night/cyber
  if (preset === 'night' || preset === 'cyber' || preset === 'neon_city') {
    for (let i = 0; i < 180; i++) {
      const x = (i * 97) % 512;
      const y = (i * 53) % 280;
      const r = i % 7 === 0 ? 1.8 : 0.9;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + (i % 6) * 0.1})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === 'day' || preset === 'cloudy') {
    // Soft horizon clouds
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 14; i++) {
      const cx = (i * 43) % 512;
      const cy = 200 + (i % 4) * 28;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48 + (i % 3) * 18, 12 + (i % 2) * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
