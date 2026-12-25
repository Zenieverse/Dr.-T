#!/usr/bin/env node
/**
 * Generates an original, self-contained binary glTF 2.0 (.glb) low-poly
 * valley diorama for AFTERLIGHT: Worlds Reborn (PICO Spatial SDK 6.3.4).
 *
 * Output:
 *   pico-space-program/afterlight-xr/pico-app/app/src/main/assets/afterlight_valley.glb
 *
 * Required named nodes:
 *   - node_valley_terrain
 *   - node_water
 *   - node_site_shelter
 *   - node_site_water
 *   - node_site_farm
 *
 * Coordinate convention: right-handed Y-up, 1 unit = 1 meter.
 * Provenance: 100% original procedural geometry created for Zenieverse/Dr.-T.
 * Zero external dependencies and zero copyrighted assets.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(
  __dirname,
  "../pico-app/app/src/main/assets/afterlight_valley.glb",
);

// --- Deterministic PRNG (Mulberry32) ---
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Minimal 3D vector helpers ---
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const norm = (v) => {
  const l = len(v);
  return l > 1e-8 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0];
};
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// --- Mesh bucket keyed by material index (flat-shaded per-triangle normals) ---
class MeshBuilder {
  constructor() {
    this.buckets = new Map();
  }

  _bucket(mat) {
    if (!this.buckets.has(mat)) {
      this.buckets.set(mat, { positions: [], normals: [], indices: [] });
    }
    return this.buckets.get(mat);
  }

  tri(mat, a, b, c) {
    const ab = sub(b, a);
    const ac = sub(c, a);
    const nRaw = cross(ab, ac);
    if (len(nRaw) < 1e-7) return; // skip degenerate triangle
    const n = norm(nRaw);
    const bucket = this._bucket(mat);
    const base = bucket.positions.length / 3;
    for (const p of [a, b, c]) {
      bucket.positions.push(p[0], p[1], p[2]);
      bucket.normals.push(n[0], n[1], n[2]);
    }
    bucket.indices.push(base, base + 1, base + 2);
  }

  quad(mat, a, b, c, d) {
    this.tri(mat, a, b, c);
    this.tri(mat, a, c, d);
  }

  box(mat, cx, cy, cz, sx, sy, sz, rotY = 0) {
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const p = (x, y, z) => [
      cx + x * cos + z * sin,
      cy + y,
      cz - x * sin + z * cos,
    ];
    const v = [
      p(-hx, -hy, -hz), // 0
      p(hx, -hy, -hz), // 1
      p(hx, hy, -hz), // 2
      p(-hx, hy, -hz), // 3
      p(-hx, -hy, hz), // 4
      p(hx, -hy, hz), // 5
      p(hx, hy, hz), // 6
      p(-hx, hy, hz), // 7
    ];
    // Outward CCW winding
    this.quad(mat, v[4], v[5], v[6], v[7]); // +Z front
    this.quad(mat, v[1], v[0], v[3], v[2]); // -Z back
    this.quad(mat, v[5], v[1], v[2], v[6]); // +X right
    this.quad(mat, v[0], v[4], v[7], v[3]); // -X left
    this.quad(mat, v[7], v[6], v[2], v[3]); // +Y top
    this.quad(mat, v[0], v[1], v[5], v[4]); // -Y bottom
  }

  cylinder(mat, cx, cy, cz, rBottom, rTop, height, sides = 8, rotOffset = 0) {
    const y0 = cy;
    const y1 = cy + height;
    const bot = [];
    const top = [];
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i / sides) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      bot.push([cx + ca * rBottom, y0, cz + sa * rBottom]);
      top.push([cx + ca * rTop, y1, cz + sa * rTop]);
    }
    const cBot = [cx, y0, cz];
    const cTop = [cx, y1, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      // Outward CCW side wall
      this.quad(mat, bot[j], bot[i], top[i], top[j]);
      if (rTop > 1e-4) this.tri(mat, cTop, top[j], top[i]);
      if (rBottom > 1e-4) this.tri(mat, cBot, bot[i], bot[j]);
    }
  }

  cone(mat, cx, cy, cz, radius, height, sides = 8, rotOffset = 0) {
    const apex = [cx, cy + height, cz];
    const base = [];
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i / sides) * Math.PI * 2;
      base.push([cx + Math.cos(a) * radius, cy, cz + Math.sin(a) * radius]);
    }
    const center = [cx, cy, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.tri(mat, base[j], base[i], apex);
      this.tri(mat, center, base[i], base[j]);
    }
  }

  prismGable(mat, cx, cy, cz, width, height, depth, rotY = 0) {
    // Triangular gable roof extruded along Z
    const hw = width / 2;
    const hd = depth / 2;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const p = (x, y, z) => [
      cx + x * cos + z * sin,
      cy + y,
      cz - x * sin + z * cos,
    ];
    const fl = p(-hw, 0, hd);
    const fr = p(hw, 0, hd);
    const ft = p(0, height, hd);
    const bl = p(-hw, 0, -hd);
    const br = p(hw, 0, -hd);
    const bt = p(0, height, -hd);
    this.tri(mat, fl, fr, ft); // +Z gable
    this.tri(mat, br, bl, bt); // -Z gable
    this.quad(mat, fr, br, bt, ft); // +X roof slope
    this.quad(mat, bl, fl, ft, bt); // -X roof slope
    this.quad(mat, bl, br, fr, fl); // underside
  }

  rock(mat, cx, cy, cz, rx, ry, rz, rng) {
    const sides = 7;
    const ring0 = [];
    const ring1 = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const jit = 0.78 + rng() * 0.36;
      ring0.push([cx + Math.cos(a) * rx * jit, cy, cz + Math.sin(a) * rz * jit]);
      const jit2 = 0.55 + rng() * 0.35;
      ring1.push([
        cx + Math.cos(a + 0.28) * rx * 0.65 * jit2,
        cy + ry * (0.72 + rng() * 0.34),
        cz + Math.sin(a + 0.28) * rz * 0.65 * jit2,
      ]);
    }
    const peak = [cx, cy + ry * 1.15, cz];
    const bot = [cx, cy, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.quad(mat, ring0[j], ring0[i], ring1[i], ring1[j]);
      this.tri(mat, ring1[j], ring1[i], peak);
      this.tri(mat, bot, ring0[i], ring0[j]);
    }
  }
}

// --- Material palette (PBR metallic-roughness) ---
const MATERIALS = [
  // 0: Valley meadow / earth (tinted dynamically in-engine)
  {
    name: "mat_valley_meadow",
    pbrMetallicRoughness: {
      baseColorFactor: [0.27, 0.39, 0.28, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.92,
    },
  },
  // 1: Slate rock / mountains / ruins
  {
    name: "mat_slate_rock",
    pbrMetallicRoughness: {
      baseColorFactor: [0.36, 0.38, 0.42, 1.0],
      metallicFactor: 0.04,
      roughnessFactor: 0.88,
    },
  },
  // 2: Peak limestone / light ridge snow
  {
    name: "mat_peak_crest",
    pbrMetallicRoughness: {
      baseColorFactor: [0.76, 0.79, 0.82, 1.0],
      metallicFactor: 0.02,
      roughnessFactor: 0.75,
    },
  },
  // 3: Riverbank sand / carved bed
  {
    name: "mat_riverbed",
    pbrMetallicRoughness: {
      baseColorFactor: [0.42, 0.37, 0.29, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.95,
    },
  },
  // 4: Water surface (semi-transparent cool teal)
  {
    name: "mat_valley_water",
    alphaMode: "BLEND",
    pbrMetallicRoughness: {
      baseColorFactor: [0.16, 0.50, 0.64, 0.88],
      metallicFactor: 0.14,
      roughnessFactor: 0.18,
    },
  },
  // 5: Timber / wood
  {
    name: "mat_timber",
    pbrMetallicRoughness: {
      baseColorFactor: [0.42, 0.28, 0.17, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.84,
    },
  },
  // 6: Pine foliage
  {
    name: "mat_pine_foliage",
    pbrMetallicRoughness: {
      baseColorFactor: [0.17, 0.34, 0.22, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.88,
    },
  },
  // 7: Shelter roof slate
  {
    name: "mat_roof_slate",
    pbrMetallicRoughness: {
      baseColorFactor: [0.24, 0.31, 0.36, 1.0],
      metallicFactor: 0.08,
      roughnessFactor: 0.72,
    },
  },
  // 8: Warm lantern / hearth emissive glow
  {
    name: "mat_warm_lantern",
    emissiveFactor: [1.0, 0.62, 0.22],
    pbrMetallicRoughness: {
      baseColorFactor: [1.0, 0.82, 0.45, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.35,
    },
  },
  // 9: Dew collector sail (metallic sky blue)
  {
    name: "mat_collector_sail",
    pbrMetallicRoughness: {
      baseColorFactor: [0.34, 0.62, 0.80, 1.0],
      metallicFactor: 0.45,
      roughnessFactor: 0.32,
    },
  },
  // 10: Copper / brass pipe accent
  {
    name: "mat_copper_pipe",
    pbrMetallicRoughness: {
      baseColorFactor: [0.72, 0.44, 0.26, 1.0],
      metallicFactor: 0.75,
      roughnessFactor: 0.38,
    },
  },
  // 11: Dark fertile farm soil
  {
    name: "mat_farm_soil",
    pbrMetallicRoughness: {
      baseColorFactor: [0.23, 0.16, 0.11, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.96,
    },
  },
  // 12: Fresh crop sprouts
  {
    name: "mat_crop_sprout",
    pbrMetallicRoughness: {
      baseColorFactor: [0.30, 0.66, 0.28, 1.0],
      metallicFactor: 0.0,
      roughnessFactor: 0.78,
    },
  },
];

// --- Valley height function (shared by terrain, trees, rocks, water) ---
function riverCenterX(z) {
  return -0.26 + Math.sin(z * 2.1 + 0.5) * 0.22;
}

function terrainHeight(x, z) {
  // Normalized amphitheater coordinates
  const nx = x / 1.55;
  const nz = (z + 0.05) / 1.05;

  // Back ridge curves warmly around behind the settlement
  const backRidge = smoothstep(-0.18, -0.96, z) * (0.28 + 0.08 * Math.sin(x * 3.1 + 0.4));
  const sideWalls = smoothstep(0.62, 1.08, Math.abs(nx)) * smoothstep(0.65, -0.45, z) * 0.24;

  // Jagged peak silhouettes along rear horizon
  const peakA = Math.exp(-(((x + 1.02) / 0.42) ** 2 + ((z + 0.78) / 0.30) ** 2)) * 0.26;
  const peakB = Math.exp(-(((x - 0.12) / 0.48) ** 2 + ((z + 0.88) / 0.32) ** 2)) * 0.34;
  const peakC = Math.exp(-(((x - 1.12) / 0.40) ** 2 + ((z + 0.74) / 0.28) ** 2)) * 0.24;

  // Gentle organic ripples
  const noise =
    Math.sin(x * 4.2 + z * 2.8) * 0.018 +
    Math.cos(x * 7.1 - z * 5.3) * 0.009;

  // Subtle carved river channel
  const distRiver = Math.abs(x - riverCenterX(z));
  const riverCut = (1 - smoothstep(0.08, 0.26, distRiver)) * 0.085;

  let h = 0.045 + backRidge + sideWalls + peakA + peakB + peakC + noise - riverCut;

  // Flatten the three build pads cleanly so structures sit flush
  const shelterMask = 1 - smoothstep(0.18, 0.34, Math.hypot(x + 0.88, z - 0.02));
  const waterPadMask = 1 - smoothstep(0.16, 0.30, Math.hypot(x + 0.56, z - 0.34));
  const farmMask = 1 - smoothstep(0.20, 0.36, Math.hypot(x - 0.86, z - 0.06));
  const hearthMask = 1 - smoothstep(0.12, 0.24, Math.hypot(x - 0.06, z - 0.18));

  h = h * (1 - shelterMask) + 0.10 * shelterMask;
  h = h * (1 - waterPadMask) + 0.025 * waterPadMask;
  h = h * (1 - farmMask) + 0.065 * farmMask;
  h = h * (1 - hearthMask) + 0.055 * hearthMask;

  // Taper edges slightly downward for a crisp miniature diorama skirt
  const edgeFade = smoothstep(0.95, 1.0, Math.max(Math.abs(nx), Math.abs(nz)));
  h = h * (1 - edgeFade * 0.22);

  return h;
}

const SHELTER_POS = [-0.88, 0.10, 0.02];
const WATER_SITE_POS = [-0.56, 0.025, 0.34];
const FARM_POS = [0.86, 0.065, 0.06];
const WATER_LEVEL = 0.015;

// --- 1. Build node_valley_terrain ---
function buildValleyTerrain() {
  const rng = createRng(20261224);
  const mb = new MeshBuilder();

  const cols = 28;
  const rows = 20;
  const xMin = -1.55;
  const xMax = 1.55;
  const zMin = -1.05;
  const zMax = 0.82;
  const baseBottomY = -0.14;

  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const row = [];
    const z = zMin + (r / rows) * (zMax - zMin);
    for (let c = 0; c <= cols; c++) {
      const x = xMin + (c / cols) * (xMax - xMin);
      row.push([x, terrainHeight(x, z), z]);
    }
    grid.push(row);
  }

  // Terrain surface triangles colored by elevation & river distance
  const classifyMat = (p1, p2, p3) => {
    const cy = (p1[1] + p2[1] + p3[1]) / 3;
    const cx = (p1[0] + p2[0] + p3[0]) / 3;
    const cz = (p1[2] + p2[2] + p3[2]) / 3;
    if (cy > 0.44) return 2; // Peak crest
    if (cy > 0.20) return 1; // Mountain slate
    if (Math.abs(cx - riverCenterX(cz)) < 0.18 && cy < 0.06) return 3; // Riverbed
    return 0; // Valley meadow
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v00 = grid[r][c];
      const v10 = grid[r][c + 1];
      const v01 = grid[r + 1][c];
      const v11 = grid[r + 1][c + 1];
      // CCW upward (+Y) facing triangles
      mb.tri(classifyMat(v00, v01, v11), v00, v01, v11);
      mb.tri(classifyMat(v00, v11, v10), v00, v11, v10);
    }
  }

  // Clean diorama plinth skirt around all 4 edges + bottom cap
  for (let c = 0; c < cols; c++) {
    // Front (+Z)
    const f0 = grid[rows][c];
    const f1 = grid[rows][c + 1];
    mb.quad(1, [f0[0], baseBottomY, f0[2]], [f1[0], baseBottomY, f1[2]], f1, f0);
    // Back (-Z)
    const b0 = grid[0][c];
    const b1 = grid[0][c + 1];
    mb.quad(1, [b1[0], baseBottomY, b1[2]], [b0[0], baseBottomY, b0[2]], b0, b1);
  }
  for (let r = 0; r < rows; r++) {
    // Left (-X)
    const l0 = grid[r][0];
    const l1 = grid[r + 1][0];
    mb.quad(1, [l0[0], baseBottomY, l0[2]], [l1[0], baseBottomY, l1[2]], l1, l0);
    // Right (+X)
    const r0 = grid[r][cols];
    const r1 = grid[r + 1][cols];
    mb.quad(1, [r1[0], baseBottomY, r1[2]], [r0[0], baseBottomY, r0[2]], r0, r1);
  }
  // Underside cap
  mb.quad(
    1,
    [xMin, baseBottomY, zMin],
    [xMax, baseBottomY, zMin],
    [xMax, baseBottomY, zMax],
    [xMin, baseBottomY, zMax],
  );

  // Post-collapse stone ruin archway overlooking the north valley ridge
  const archX = 0.08;
  const archZ = -0.34;
  const archY = terrainHeight(archX, archZ) - 0.01;
  mb.box(1, archX - 0.14, archY + 0.11, archZ, 0.06, 0.22, 0.06, 0.12);
  mb.box(1, archX + 0.14, archY + 0.09, archZ, 0.06, 0.18, 0.06, -0.06);
  mb.box(1, archX - 0.02, archY + 0.21, archZ, 0.34, 0.05, 0.07, 0.05);
  mb.box(1, archX + 0.27, archY + 0.03, archZ + 0.08, 0.10, 0.06, 0.07, 0.42); // fallen stone

  // Central stone hearth marker (decorative landmark only — NOT a building)
  const hx = 0.06;
  const hz = 0.18;
  const hy = terrainHeight(hx, hz);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mb.box(1, hx + Math.cos(a) * 0.065, hy + 0.012, hz + Math.sin(a) * 0.065, 0.035, 0.024, 0.03, a);
  }
  mb.cone(8, hx, hy + 0.012, hz, 0.028, 0.055, 6); // subtle ember flame

  // Stylized low-poly pine trees tucked along outer ridges (clear of build pads)
  const trees = [
    [-1.28, -0.32, 1.05], [-1.18, -0.52, 0.90], [-0.92, -0.44, 0.85],
    [-0.58, -0.48, 1.00], [-0.34, -0.40, 0.78], [0.46, -0.46, 0.95],
    [0.72, -0.42, 1.12], [0.98, -0.48, 0.88], [1.26, -0.34, 1.02],
    [1.32, -0.02, 0.82], [-1.32, 0.28, 0.76], [1.28, 0.42, 0.80],
  ];
  for (const [tx, tz, s] of trees) {
    const ty = terrainHeight(tx, tz) - 0.01;
    mb.cylinder(5, tx, ty, tz, 0.016 * s, 0.011 * s, 0.09 * s, 6);
    mb.cone(6, tx, ty + 0.07 * s, tz, 0.075 * s, 0.14 * s, 7, rng() * Math.PI);
    mb.cone(6, tx, ty + 0.15 * s, tz, 0.056 * s, 0.12 * s, 7, rng() * Math.PI);
  }

  // Scattered mossy boulders
  const rocks = [
    [-0.42, -0.18, 0.06, 0.04, 0.05],
    [0.36, -0.12, 0.07, 0.045, 0.055],
    [0.44, 0.44, 0.055, 0.032, 0.045],
    [-1.12, 0.46, 0.065, 0.038, 0.05],
    [0.14, 0.52, 0.05, 0.028, 0.04],
  ];
  for (const [rx, rz, sx, sy, sz] of rocks) {
    mb.rock(1, rx, terrainHeight(rx, rz) - 0.01, rz, sx, sy, sz, rng);
  }

  return mb;
}

// --- 2. Build node_water ---
function buildWater() {
  const mb = new MeshBuilder();
  const segs = 18;
  const zMin = -0.82;
  const zMax = 0.80;
  const halfW = 0.185;

  for (let i = 0; i < segs; i++) {
    const z0 = zMin + (i / segs) * (zMax - zMin);
    const z1 = zMin + ((i + 1) / segs) * (zMax - zMin);
    const x0 = riverCenterX(z0);
    const x1 = riverCenterX(z1);
    const a = [x0 - halfW, WATER_LEVEL, z0];
    const b = [x0 + halfW, WATER_LEVEL, z0];
    const c = [x1 + halfW, WATER_LEVEL, z1];
    const d = [x1 - halfW, WATER_LEVEL, z1];
    // Outward +Y upward normal
    mb.quad(4, a, d, c, b);
  }
  return mb;
}

// --- 3. Build node_site_shelter (origin at SHELTER_POS) ---
function buildShelter() {
  const mb = new MeshBuilder();
  // Dressed stone foundation pad
  mb.box(1, 0, 0.02, 0, 0.34, 0.04, 0.28, 0.08);
  // Timber cabin walls
  mb.box(5, 0, 0.10, 0, 0.24, 0.12, 0.19, 0.08);
  // Pitched slate gable roof
  mb.prismGable(7, 0, 0.155, 0, 0.29, 0.12, 0.23, 0.08);
  // Stone chimney
  mb.box(1, 0.075, 0.21, -0.055, 0.045, 0.12, 0.045, 0.08);
  // Warm glowing doorway lantern
  mb.box(8, 0, 0.085, 0.105, 0.042, 0.068, 0.018, 0.08);
  // Small firewood stack
  mb.cylinder(5, -0.14, 0.045, 0.06, 0.015, 0.015, 0.06, 6);
  mb.cylinder(5, -0.115, 0.045, 0.07, 0.015, 0.015, 0.06, 6);
  return mb;
}

// --- 4. Build node_site_water (origin at WATER_SITE_POS) ---
function buildWaterCollector() {
  const mb = new MeshBuilder();
  // Octagonal stone cistern base
  mb.cylinder(1, 0, 0, 0, 0.135, 0.135, 0.095, 8);
  // Inner glistening water disc
  mb.cylinder(4, 0, 0.096, 0, 0.105, 0.105, 0.008, 8);
  // Three timber support posts
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    mb.cylinder(5, Math.cos(a) * 0.105, 0.08, Math.sin(a) * 0.105, 0.014, 0.011, 0.21, 6);
  }
  // Angled metallic-blue condensation collector sails
  mb.box(9, -0.05, 0.24, -0.02, 0.18, 0.11, 0.012, 0.45);
  mb.box(9, 0.06, 0.22, 0.04, 0.16, 0.10, 0.012, -0.52);
  // Copper intake pipe down to cistern
  mb.cylinder(10, 0, 0.09, 0, 0.016, 0.016, 0.17, 6);
  return mb;
}

// --- 5. Build node_site_farm (origin at FARM_POS) ---
function buildFarm() {
  const mb = new MeshBuilder();
  // Three stepped raised timber planting beds with soil & sprouting crops
  const bedOffsets = [-0.09, 0.0, 0.09];
  for (let b = 0; b < bedOffsets.length; b++) {
    const bz = bedOffsets[b];
    const by = 0.02 + b * 0.012;
    mb.box(5, 0, by, bz, 0.32, 0.04, 0.072, -0.10);
    mb.box(11, 0, by + 0.018, bz, 0.29, 0.014, 0.054, -0.10);
    for (let s = -2; s <= 2; s++) {
      const sx = s * 0.052;
      mb.cone(12, sx, by + 0.025, bz - sx * Math.sin(-0.10), 0.016, 0.042, 6, s * 0.4);
    }
  }
  // Corner wooden rain barrel + stone stepping border
  mb.cylinder(5, -0.18, 0.0, -0.09, 0.036, 0.038, 0.082, 8);
  mb.cylinder(4, -0.18, 0.083, -0.09, 0.029, 0.029, 0.005, 8);
  // Corner fence posts
  for (const [fx, fz] of [[-0.19, 0.14], [0.19, 0.12], [0.19, -0.13]]) {
    mb.cylinder(5, fx, 0, fz, 0.010, 0.009, 0.085, 5);
  }
  return mb;
}

// --- Serialize MeshBuilder entries into glTF 2.0 JSON + BIN ---
function buildGlb() {
  const specs = [
    { name: "node_valley_terrain", builder: buildValleyTerrain(), translation: [0, 0, 0] },
    { name: "node_water", builder: buildWater(), translation: [0, 0, 0] },
    { name: "node_site_shelter", builder: buildShelter(), translation: SHELTER_POS },
    { name: "node_site_water", builder: buildWaterCollector(), translation: WATER_SITE_POS },
    { name: "node_site_farm", builder: buildFarm(), translation: FARM_POS },
  ];

  const binChunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];

  const pushAligned = (typedArray, target) => {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const pad = (4 - (raw.length % 4)) % 4;
    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: raw.length,
      target,
    });
    binChunks.push(raw);
    if (pad > 0) binChunks.push(Buffer.alloc(pad, 0));
    byteOffset += raw.length + pad;
    return viewIndex;
  };

  for (const spec of specs) {
    const primitives = [];
    for (const [matIdx, bucket] of [...spec.builder.buckets.entries()].sort((a, b) => a[0] - b[0])) {
      if (bucket.indices.length === 0) continue;
      const posArr = new Float32Array(bucket.positions);
      const normArr = new Float32Array(bucket.normals);
      const idxArr =
        posArr.length / 3 > 65535
          ? new Uint32Array(bucket.indices)
          : new Uint16Array(bucket.indices);

      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < posArr.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          if (posArr[i + k] < min[k]) min[k] = posArr[i + k];
          if (posArr[i + k] > max[k]) max[k] = posArr[i + k];
        }
      }

      const posView = pushAligned(posArr, 34962); // ARRAY_BUFFER
      const normView = pushAligned(normArr, 34962);
      const idxView = pushAligned(idxArr, 34963); // ELEMENT_ARRAY_BUFFER

      const posAcc = accessors.length;
      accessors.push({
        bufferView: posView,
        componentType: 5126, // FLOAT
        count: posArr.length / 3,
        type: "VEC3",
        min,
        max,
      });

      const normAcc = accessors.length;
      accessors.push({
        bufferView: normView,
        componentType: 5126,
        count: normArr.length / 3,
        type: "VEC3",
      });

      const idxAcc = accessors.length;
      accessors.push({
        bufferView: idxView,
        componentType: idxArr instanceof Uint32Array ? 5125 : 5123,
        count: idxArr.length,
        type: "SCALAR",
      });

      primitives.push({
        attributes: { POSITION: posAcc, NORMAL: normAcc },
        indices: idxAcc,
        material: matIdx,
        mode: 4, // TRIANGLES
      });
    }

    const meshIndex = meshes.length;
    meshes.push({ name: `${spec.name}_mesh`, primitives });
    nodes.push({
      name: spec.name,
      mesh: meshIndex,
      translation: spec.translation,
    });
  }

  // Wrap the 5 required named nodes under a single diorama root
  const childIndices = nodes.map((_, i) => i);
  const rootIndex = nodes.length;
  nodes.push({
    name: "afterlight_valley_root",
    children: childIndices,
  });

  const binBuffer = Buffer.concat(binChunks);
  const gltf = {
    asset: {
      version: "2.0",
      generator: "Zenieverse afterlight-xr generate-valley-glb.mjs",
      copyright: "Original procedural asset for AFTERLIGHT: Worlds Reborn (Zenieverse)",
    },
    scene: 0,
    scenes: [{ name: "AfterlightValley", nodes: [rootIndex] }],
    nodes,
    meshes,
    materials: MATERIALS,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuffer.length }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), "utf8");
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.write("JSON", 4, "ascii");

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuffer.length, 0);
  binHeader.write("BIN\0", 4, "ascii");

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuffer]);
}

// --- Built-in strict glTF 2.0 binary validator ---
function validateGlb(buf) {
  const magic = buf.subarray(0, 4).toString("ascii");
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== "glTF") throw new Error(`Invalid magic: ${magic}`);
  if (version !== 2) throw new Error(`Invalid version: ${version}`);
  if (totalLen !== buf.length) throw new Error(`Length mismatch: header=${totalLen}, actual=${buf.length}`);

  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.subarray(16, 20).toString("ascii");
  if (jsonType !== "JSON" || jsonLen % 4 !== 0) throw new Error("Invalid JSON chunk header");
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));

  const binStart = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binStart);
  const binType = buf.subarray(binStart + 4, binStart + 8).toString("ascii");
  if (binType !== "BIN\0" || binLen % 4 !== 0) throw new Error("Invalid BIN chunk header");
  const bin = buf.subarray(binStart + 8, binStart + 8 + binLen);
  if (bin.length !== gltf.buffers[0].byteLength) throw new Error("BIN length mismatch");

  const requiredNodes = [
    "node_valley_terrain",
    "node_water",
    "node_site_shelter",
    "node_site_water",
    "node_site_farm",
  ];
  const nodeNames = new Set(gltf.nodes.map((n) => n.name));
  for (const r of requiredNodes) {
    if (!nodeNames.has(r)) throw new Error(`Missing required node: ${r}`);
  }

  let totalTriangles = 0;
  let totalVertices = 0;
  const worldMin = [Infinity, Infinity, Infinity];
  const worldMax = [-Infinity, -Infinity, -Infinity];

  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    const t = node.translation || [0, 0, 0];
    const mesh = gltf.meshes[node.mesh];
    for (const prim of mesh.primitives) {
      const posAcc = gltf.accessors[prim.attributes.POSITION];
      const normAcc = gltf.accessors[prim.attributes.NORMAL];
      const idxAcc = gltf.accessors[prim.indices];
      if (!posAcc || !normAcc || !idxAcc) throw new Error(`Missing accessor in ${node.name}`);
      if (posAcc.count !== normAcc.count) throw new Error(`Position/normal count mismatch in ${node.name}`);
      totalVertices += posAcc.count;
      totalTriangles += idxAcc.count / 3;

      for (let k = 0; k < 3; k++) {
        worldMin[k] = Math.min(worldMin[k], posAcc.min[k] + t[k]);
        worldMax[k] = Math.max(worldMax[k], posAcc.max[k] + t[k]);
      }

      // Check normals are unit-length & finite
      const nv = gltf.bufferViews[normAcc.bufferView];
      for (let i = 0; i < normAcc.count; i++) {
        const off = nv.byteOffset + i * 12;
        const x = bin.readFloatLE(off);
        const y = bin.readFloatLE(off + 4);
        const z = bin.readFloatLE(off + 8);
        const l = Math.hypot(x, y, z);
        if (!Number.isFinite(l) || Math.abs(l - 1) > 0.01) {
          throw new Error(`Invalid normal length ${l} in ${node.name}`);
        }
      }

      // Check indices within vertex bounds
      const iv = gltf.bufferViews[idxAcc.bufferView];
      const stride = idxAcc.componentType === 5125 ? 4 : 2;
      for (let i = 0; i < idxAcc.count; i++) {
        const off = iv.byteOffset + i * stride;
        const idx = stride === 4 ? bin.readUInt32LE(off) : bin.readUInt16LE(off);
        if (idx >= posAcc.count) throw new Error(`Out-of-bounds index ${idx} in ${node.name}`);
      }
    }
  }

  return {
    bytes: buf.length,
    nodes: gltf.nodes.map((n) => n.name),
    materials: gltf.materials.length,
    meshes: gltf.meshes.length,
    totalVertices,
    totalTriangles,
    boundsMin: worldMin.map((n) => Number(n.toFixed(3))),
    boundsMax: worldMax.map((n) => Number(n.toFixed(3))),
  };
}

const glb = buildGlb();
const report = validateGlb(glb);
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, glb);
console.log("Generated & validated:", OUT_PATH);
console.log(JSON.stringify(report, null, 2));
