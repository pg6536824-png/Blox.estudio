import { TERRAIN_MATERIALS } from '../data/materials';
import { TerrainConfig, TerrainMaterial } from '../types/studio';

export function createFlatTerrain(size = 160, resolution = 48): TerrainConfig {
  const count = resolution * resolution;
  const heights = new Array<number>(count).fill(0);
  const colors = new Array<number>(count * 3);
  const grass = TERRAIN_MATERIALS[0].rgb;
  for (let i = 0; i < count; i++) {
    colors[i * 3] = grass[0];
    colors[i * 3 + 1] = grass[1];
    colors[i * 3 + 2] = grass[2];
  }
  return {
    enabled: false,
    resolution,
    size,
    heights,
    colors,
    waterLevel: -2.2,
    showWater: false,
  };
}

export function generateHillsTerrain(
  size = 160,
  resolution = 48,
  amplitude = 8,
  island = false,
): TerrainConfig {
  const count = resolution * resolution;
  const heights = new Array<number>(count);
  const colors = new Array<number>(count * 3);

  const grass = TERRAIN_MATERIALS[0].rgb;
  const sand = TERRAIN_MATERIALS[1].rgb;
  const rock = TERRAIN_MATERIALS[2].rgb;
  const snow = TERRAIN_MATERIALS[3].rgb;

  for (let iz = 0; iz < resolution; iz++) {
    for (let ix = 0; ix < resolution; ix++) {
      const idx = iz * resolution + ix;
      const nx = ix / (resolution - 1) - 0.5;
      const nz = iz / (resolution - 1) - 0.5;
      const dist = Math.sqrt(nx * nx + nz * nz);

      let h =
        Math.sin(nx * 10.5) * Math.cos(nz * 9.2) * amplitude * 0.55 +
        Math.sin(nx * 22 + 1.2) * Math.sin(nz * 20 - 0.7) * amplitude * 0.22 +
        Math.cos((nx + nz) * 6.5) * amplitude * 0.3;

      if (island) {
        const falloff = Math.max(0, 1 - dist * 2.25);
        h = h * falloff + falloff * 6.5 - 4.2;
      } else {
        // Keep central area slightly flatter for building
        const centerFlat = Math.min(1, Math.max(0, (dist - 0.14) / 0.25));
        h *= centerFlat;
      }

      heights[idx] = Number(h.toFixed(2));

      let rgb = grass;
      if (island && h < 0.2) rgb = sand;
      else if (h > amplitude * 0.65) rgb = snow;
      else if (h > amplitude * 0.38) rgb = rock;

      colors[idx * 3] = rgb[0];
      colors[idx * 3 + 1] = rgb[1];
      colors[idx * 3 + 2] = rgb[2];
    }
  }

  return {
    enabled: true,
    resolution,
    size,
    heights,
    colors,
    waterLevel: island ? -1.4 : -3.5,
    showWater: island,
  };
}

export function applyTerrainBrush(
  terrain: TerrainConfig,
  worldX: number,
  worldZ: number,
  tool: 'sculpt_up' | 'sculpt_down' | 'smooth' | 'flatten' | 'paint',
  brushRadius: number,
  strength: number,
  paintMat: TerrainMaterial,
  flattenHeight = 0,
): TerrainConfig {
  const { resolution, size } = terrain;
  const heights = terrain.heights.slice();
  const colors = terrain.colors.slice();
  const matRgb = TERRAIN_MATERIALS.find((m) => m.id === paintMat)?.rgb ?? [0.3, 0.58, 0.25];
  const half = size / 2;

  for (let iz = 0; iz < resolution; iz++) {
    for (let ix = 0; ix < resolution; ix++) {
      const wx = (ix / (resolution - 1)) * size - half;
      const wz = (iz / (resolution - 1)) * size - half;
      const dist = Math.hypot(wx - worldX, wz - worldZ);
      if (dist > brushRadius) continue;

      const falloff = 1 - dist / brushRadius;
      const w = falloff * falloff * strength;
      const idx = iz * resolution + ix;

      if (tool === 'sculpt_up') {
        heights[idx] = Math.min(28, heights[idx] + w * 0.8);
      } else if (tool === 'sculpt_down') {
        heights[idx] = Math.max(-14, heights[idx] - w * 0.8);
      } else if (tool === 'flatten') {
        heights[idx] = heights[idx] + (flattenHeight - heights[idx]) * Math.min(1, w * 0.65);
      } else if (tool === 'smooth') {
        let sum = heights[idx];
        let cnt = 1;
        if (ix > 0) { sum += heights[idx - 1]; cnt++; }
        if (ix < resolution - 1) { sum += heights[idx + 1]; cnt++; }
        if (iz > 0) { sum += heights[idx - resolution]; cnt++; }
        if (iz < resolution - 1) { sum += heights[idx + resolution]; cnt++; }
        const avg = sum / cnt;
        heights[idx] = heights[idx] + (avg - heights[idx]) * Math.min(1, w * 0.7);
      } else if (tool === 'paint') {
        const blend = Math.min(1, w * 0.9);
        colors[idx * 3] = colors[idx * 3] * (1 - blend) + matRgb[0] * blend;
        colors[idx * 3 + 1] = colors[idx * 3 + 1] * (1 - blend) + matRgb[1] * blend;
        colors[idx * 3 + 2] = colors[idx * 3 + 2] * (1 - blend) + matRgb[2] * blend;
      }
    }
  }

  return { ...terrain, heights, colors };
}

export function sampleTerrainHeight(terrain: TerrainConfig, worldX: number, worldZ: number): number {
  if (!terrain.enabled) return 0;
  const half = terrain.size / 2;
  const u = (worldX + half) / terrain.size;
  const v = (worldZ + half) / terrain.size;
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0;

  const fx = u * (terrain.resolution - 1);
  const fz = v * (terrain.resolution - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(terrain.resolution - 1, x0 + 1);
  const z1 = Math.min(terrain.resolution - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = terrain.heights[z0 * terrain.resolution + x0] ?? 0;
  const h10 = terrain.heights[z0 * terrain.resolution + x1] ?? 0;
  const h01 = terrain.heights[z1 * terrain.resolution + x0] ?? 0;
  const h11 = terrain.heights[z1 * terrain.resolution + x1] ?? 0;

  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - tz) + h1 * tz;
}
