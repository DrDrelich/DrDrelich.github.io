/*!
 * Crystal Ball (formerly the Q&A Sovereign MK-II slot machine)
 * engine.js — a small, dependency-free WebGL 2 renderer.
 *
 * The original Stitch export ran on three.js r169. To keep this page strictly
 * vanilla, this file re-implements only the parts that scene uses, following
 * three.js' own formulas so the picture matches the original:
 *   - geometry: RoundedBox, Box, Cylinder, Sphere, Plane, Tube (centripetal Catmull-Rom)
 *   - MeshPhysical / MeshStandard lighting (GGX, clearcoat, multi-scatter IBL)
 *   - the studio environment map, prefiltered on the GPU (PMREM equivalent)
 *   - directional-light PCF shadows, exp2 fog, additive sprites
 *   - UnrealBloom (5 mips) + ACES Filmic tone mapping + sRGB output
 * Crystal-ball additions: a glass material (screen-space refraction with
 * dispersion, studio reflections, ray-marched inner smoke), point-cloud
 * glitter and billboard smoke wisps, using small 2D/3D noise textures.
 */
(function (global) {
  'use strict';

  const QA = (global.QA = global.QA || {});
  const PI = Math.PI;

  /* ------------------------------------------------------------------ */
  /* Colour (three.js ColorManagement: hex values are sRGB)              */
  /* ------------------------------------------------------------------ */
  function srgbToLinear(c) {
    return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
  }

  function linearFromHex(hex, scalar) {
    const s = scalar === undefined ? 1 : scalar;
    return [
      srgbToLinear(((hex >> 16) & 255) / 255) * s,
      srgbToLinear(((hex >> 8) & 255) / 255) * s,
      srgbToLinear((hex & 255) / 255) * s
    ];
  }

  /* ------------------------------------------------------------------ */
  /* vec3                                                                */
  /* ------------------------------------------------------------------ */
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    length: (a) => Math.hypot(a[0], a[1], a[2]),
    distSq: (a, b) => {
      const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
      return x * x + y * y + z * z;
    },
    normalize: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    }
  };

  /* ------------------------------------------------------------------ */
  /* mat4 (column-major, like WebGL and three.js)                        */
  /* ------------------------------------------------------------------ */
  const m4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },

    multiply(out, a, b) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      for (let i = 0; i < 4; i++) {
        const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
        out[i * 4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
        out[i * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
        out[i * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
        out[i * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      }
      return out;
    },

    invert(out, a) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return null;
      det = 1 / det;
      out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return out;
    },

    /* Perspective projection with an optional lens shift (sx, sy in NDC units). */
    perspective(out, fovy, aspect, near, far, sx, sy) {
      const f = 1 / Math.tan(fovy / 2);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[8] = -(sx || 0);
      out[9] = -(sy || 0);
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    },

    ortho(out, l, r, b, t, n, f) {
      out.fill(0);
      out[0] = 2 / (r - l);
      out[5] = 2 / (t - b);
      out[10] = -2 / (f - n);
      out[12] = -(r + l) / (r - l);
      out[13] = -(t + b) / (t - b);
      out[14] = -(f + n) / (f - n);
      out[15] = 1;
      return out;
    },

    /* View matrix for a camera at `eye` looking at `target`. */
    lookAt(out, eye, target, up) {
      let z = v3.sub(eye, target);
      if (v3.length(z) === 0) z = [0, 0, 1];
      z = v3.normalize(z);
      let x = v3.cross(up, z);
      if (v3.length(x) === 0) x = v3.cross(up, [z[0] + 1e-4, z[1], z[2]]);
      x = v3.normalize(x);
      const y = v3.cross(z, x);
      out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
      out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
      out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
      out[12] = -v3.dot(x, eye);
      out[13] = -v3.dot(y, eye);
      out[14] = -v3.dot(z, eye);
      out[15] = 1;
      return out;
    },

    /* position + Euler (order XYZ, as three.js) + scale */
    compose(out, p, r, s) {
      const a = Math.cos(r[0]), b = Math.sin(r[0]);
      const c = Math.cos(r[1]), d = Math.sin(r[1]);
      const e = Math.cos(r[2]), f = Math.sin(r[2]);
      const ae = a * e, af = a * f, be = b * e, bf = b * f;
      out[0] = c * e * s[0];
      out[1] = (af + be * d) * s[0];
      out[2] = (bf - ae * d) * s[0];
      out[3] = 0;
      out[4] = -c * f * s[1];
      out[5] = (ae - bf * d) * s[1];
      out[6] = (be + af * d) * s[1];
      out[7] = 0;
      out[8] = d * s[2];
      out[9] = -b * c * s[2];
      out[10] = a * c * s[2];
      out[11] = 0;
      out[12] = p[0];
      out[13] = p[1];
      out[14] = p[2];
      out[15] = 1;
      return out;
    },

    /* Inverse-transpose of the upper 3x3 (mat3, column-major). */
    normalMatrix(out, m) {
      const a00 = m[0], a01 = m[1], a02 = m[2];
      const a10 = m[4], a11 = m[5], a12 = m[6];
      const a20 = m[8], a21 = m[9], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      let det = a00 * b01 + a01 * b11 + a02 * b21;
      if (!det) return out;
      det = 1 / det;
      out[0] = b01 * det;
      out[1] = b11 * det;
      out[2] = b21 * det;
      out[3] = (-a22 * a01 + a02 * a21) * det;
      out[4] = (a22 * a00 - a02 * a20) * det;
      out[5] = (-a21 * a00 + a01 * a20) * det;
      out[6] = (a12 * a01 - a02 * a11) * det;
      out[7] = (-a12 * a00 + a02 * a10) * det;
      out[8] = (a11 * a00 - a01 * a10) * det;
      return out;
    },

    transformPoint(m, p) {
      const x = p[0], y = p[1], z = p[2];
      const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
      return [
        (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w
      ];
    },

    transformDir(m, d) {
      const x = d[0], y = d[1], z = d[2];
      return [
        m[0] * x + m[4] * y + m[8] * z,
        m[1] * x + m[5] * y + m[9] * z,
        m[2] * x + m[6] * y + m[10] * z
      ];
    }
  };

  /* ------------------------------------------------------------------ */
  /* Scene graph                                                         */
  /* ------------------------------------------------------------------ */
  class Node {
    constructor() {
      this.position = [0, 0, 0];
      this.rotation = [0, 0, 0];
      this.scale = [1, 1, 1];
      this.children = [];
      this.parent = null;
      this.matrix = m4.create();
      this.world = m4.create();
      this.visible = true;
    }

    add(child) {
      child.parent = this;
      this.children.push(child);
      return child;
    }

    updateWorld(parentWorld) {
      m4.compose(this.matrix, this.position, this.rotation, this.scale);
      if (parentWorld) m4.multiply(this.world, parentWorld, this.matrix);
      else this.world.set(this.matrix);
      for (let i = 0; i < this.children.length; i++) this.children[i].updateWorld(this.world);
    }

    worldPosition() {
      return [this.world[12], this.world[13], this.world[14]];
    }
  }

  class Mesh extends Node {
    constructor(geometry, material) {
      super();
      this.geometry = geometry;
      this.material = material;
      this.castShadow = false;
      this.receiveShadow = false;
      this.normalMat = new Float32Array(9);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Geometry (ports of the three.js generators)                         */
  /* ------------------------------------------------------------------ */
  function finishGeometry(pos, nor, uv, idx) {
    const positions = new Float32Array(pos);
    let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (positions[i + k] < min[k]) min[k] = positions[i + k];
        if (positions[i + k] > max[k]) max[k] = positions[i + k];
      }
    }
    const center = v3.scale(v3.add(min, max), 0.5);
    let radius = 0;
    for (let i = 0; i < positions.length; i += 3) {
      radius = Math.max(radius, v3.distSq(center, [positions[i], positions[i + 1], positions[i + 2]]));
    }
    return {
      positions,
      normals: new Float32Array(nor),
      uvs: new Float32Array(uv),
      indices: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
      center,
      radius: Math.sqrt(radius),
      gpu: null
    };
  }

  function boxRaw(width, height, depth, wS, hS, dS) {
    const pos = [], nor = [], uv = [], idx = [];
    let numberOfVertices = 0;

    function buildPlane(u, v, w, udir, vdir, pw, ph, pd, gridX, gridY) {
      const segmentWidth = pw / gridX;
      const segmentHeight = ph / gridY;
      const widthHalf = pw / 2, heightHalf = ph / 2, depthHalf = pd / 2;
      const gridX1 = gridX + 1, gridY1 = gridY + 1;
      const vec = [0, 0, 0];
      let vertexCounter = 0;
      for (let iy = 0; iy < gridY1; iy++) {
        const y = iy * segmentHeight - heightHalf;
        for (let ix = 0; ix < gridX1; ix++) {
          const x = ix * segmentWidth - widthHalf;
          vec[u] = x * udir;
          vec[v] = y * vdir;
          vec[w] = depthHalf;
          pos.push(vec[0], vec[1], vec[2]);
          vec[u] = 0;
          vec[v] = 0;
          vec[w] = pd > 0 ? 1 : -1;
          nor.push(vec[0], vec[1], vec[2]);
          uv.push(ix / gridX, 1 - iy / gridY);
          vertexCounter++;
        }
      }
      for (let iy = 0; iy < gridY; iy++) {
        for (let ix = 0; ix < gridX; ix++) {
          const a = numberOfVertices + ix + gridX1 * iy;
          const b = numberOfVertices + ix + gridX1 * (iy + 1);
          const c = numberOfVertices + (ix + 1) + gridX1 * (iy + 1);
          const d = numberOfVertices + (ix + 1) + gridX1 * iy;
          idx.push(a, b, d, b, c, d);
        }
      }
      numberOfVertices += vertexCounter;
    }

    buildPlane(2, 1, 0, -1, -1, depth, height, width, dS, hS); // px
    buildPlane(2, 1, 0, 1, -1, depth, height, -width, dS, hS); // nx
    buildPlane(0, 2, 1, 1, 1, width, depth, height, wS, dS); // py
    buildPlane(0, 2, 1, 1, -1, width, depth, -height, wS, dS); // ny
    buildPlane(0, 1, 2, 1, -1, width, height, depth, wS, hS); // pz
    buildPlane(0, 1, 2, -1, -1, width, height, -depth, wS, hS); // nz
    return { pos, nor, uv, idx };
  }

  function box(width, height, depth) {
    const r = boxRaw(width, height, depth, 1, 1, 1);
    return finishGeometry(r.pos, r.nor, r.uv, r.idx);
  }

  /* three/addons/geometries/RoundedBoxGeometry.js */
  function roundedBox(width, height, depth, segments, radius) {
    segments = segments * 2 + 1;
    radius = Math.min(width / 2, height / 2, depth / 2, radius);
    const r = boxRaw(1, 1, 1, segments, segments, segments);
    const half = 0.5 / segments;
    const bx = width / 2 - radius, by = height / 2 - radius, bz = depth / 2 - radius;
    for (let i = 0, j = 0; i < r.pos.length; i += 3, j += 2) {
      const px = r.pos[i], py = r.pos[i + 1], pz = r.pos[i + 2];
      let nx = px - Math.sign(px) * half;
      let ny = py - Math.sign(py) * half;
      let nz = pz - Math.sign(pz) * half;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      r.pos[i] = bx * Math.sign(px) + nx * radius;
      r.pos[i + 1] = by * Math.sign(py) + ny * radius;
      r.pos[i + 2] = bz * Math.sign(pz) + nz * radius;
      r.nor[i] = nx;
      r.nor[i + 1] = ny;
      r.nor[i + 2] = nz;
      // front-face planar mapping (the only textured face used in this scene)
      r.uv[j] = 0.5 + r.pos[i] / width;
      r.uv[j + 1] = 0.5 + r.pos[i + 1] / height;
    }
    return finishGeometry(r.pos, r.nor, r.uv, r.idx);
  }

  function cylinder(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength) {
    heightSegments = heightSegments || 1;
    thetaStart = thetaStart || 0;
    thetaLength = thetaLength === undefined ? PI * 2 : thetaLength;
    const pos = [], nor = [], uv = [], idx = [];
    const grid = [];
    const halfHeight = height / 2;
    let index = 0;
    const slope = (radiusBottom - radiusTop) / height;

    for (let y = 0; y <= heightSegments; y++) {
      const row = [];
      const v = y / heightSegments;
      const radius = v * (radiusBottom - radiusTop) + radiusTop;
      for (let x = 0; x <= radialSegments; x++) {
        const u = x / radialSegments;
        const theta = u * thetaLength + thetaStart;
        const sinT = Math.sin(theta), cosT = Math.cos(theta);
        pos.push(radius * sinT, -v * height + halfHeight, radius * cosT);
        const n = v3.normalize([sinT, slope, cosT]);
        nor.push(n[0], n[1], n[2]);
        uv.push(u, 1 - v);
        row.push(index++);
      }
      grid.push(row);
    }
    for (let x = 0; x < radialSegments; x++) {
      for (let y = 0; y < heightSegments; y++) {
        const a = grid[y][x], b = grid[y + 1][x], c = grid[y + 1][x + 1], d = grid[y][x + 1];
        if (radiusTop > 0 || y !== 0) idx.push(a, b, d);
        if (radiusBottom > 0 || y !== heightSegments - 1) idx.push(b, c, d);
      }
    }

    function cap(top) {
      const centerIndexStart = index;
      const radius = top ? radiusTop : radiusBottom;
      const sign = top ? 1 : -1;
      for (let x = 1; x <= radialSegments; x++) {
        pos.push(0, halfHeight * sign, 0);
        nor.push(0, sign, 0);
        uv.push(0.5, 0.5);
        index++;
      }
      const centerIndexEnd = index;
      for (let x = 0; x <= radialSegments; x++) {
        const u = x / radialSegments;
        const theta = u * thetaLength + thetaStart;
        const cosT = Math.cos(theta), sinT = Math.sin(theta);
        pos.push(radius * sinT, halfHeight * sign, radius * cosT);
        nor.push(0, sign, 0);
        uv.push(cosT * 0.5 + 0.5, sinT * 0.5 * sign + 0.5);
        index++;
      }
      for (let x = 0; x < radialSegments; x++) {
        const c = centerIndexStart + x;
        const i = centerIndexEnd + x;
        if (top) idx.push(i, i + 1, c);
        else idx.push(i + 1, i, c);
      }
    }

    if (!openEnded) {
      if (radiusTop > 0) cap(true);
      if (radiusBottom > 0) cap(false);
    }
    return finishGeometry(pos, nor, uv, idx);
  }

  function sphere(radius, widthSegments, heightSegments) {
    const pos = [], nor = [], uv = [], idx = [];
    const grid = [];
    let index = 0;
    for (let iy = 0; iy <= heightSegments; iy++) {
      const row = [];
      const v = iy / heightSegments;
      let uOffset = 0;
      if (iy === 0) uOffset = 0.5 / widthSegments;
      else if (iy === heightSegments) uOffset = -0.5 / widthSegments;
      for (let ix = 0; ix <= widthSegments; ix++) {
        const u = ix / widthSegments;
        const x = -radius * Math.cos(u * PI * 2) * Math.sin(v * PI);
        const y = radius * Math.cos(v * PI);
        const z = radius * Math.sin(u * PI * 2) * Math.sin(v * PI);
        pos.push(x, y, z);
        const n = v3.normalize([x, y, z]);
        nor.push(n[0], n[1], n[2]);
        uv.push(u + uOffset, 1 - v);
        row.push(index++);
      }
      grid.push(row);
    }
    for (let iy = 0; iy < heightSegments; iy++) {
      for (let ix = 0; ix < widthSegments; ix++) {
        const a = grid[iy][ix + 1], b = grid[iy][ix], c = grid[iy + 1][ix], d = grid[iy + 1][ix + 1];
        if (iy !== 0) idx.push(a, b, d);
        if (iy !== heightSegments - 1) idx.push(b, c, d);
      }
    }
    return finishGeometry(pos, nor, uv, idx);
  }

  function plane(width, height) {
    const pos = [], nor = [], uv = [], idx = [];
    for (let iy = 0; iy < 2; iy++) {
      const y = iy * height - height / 2;
      for (let ix = 0; ix < 2; ix++) {
        const x = ix * width - width / 2;
        pos.push(x, -y, 0);
        nor.push(0, 0, 1);
        uv.push(ix, 1 - iy);
      }
    }
    idx.push(0, 2, 1, 2, 3, 1);
    return finishGeometry(pos, nor, uv, idx);
  }

  /* three.js CatmullRomCurve3 (centripetal, tension 0.5) with arc-length mapping */
  function catmullRomCurve(points) {
    const l = points.length;

    function getPoint(t) {
      const p = (l - 1) * t;
      let intPoint = Math.floor(p);
      let weight = p - intPoint;
      if (weight === 0 && intPoint === l - 1) {
        intPoint = l - 2;
        weight = 1;
      }
      const p0 = intPoint > 0 ? points[(intPoint - 1) % l] : v3.add(v3.sub(points[0], points[1]), points[0]);
      const p1 = points[intPoint % l];
      const p2 = points[(intPoint + 1) % l];
      const p3 = intPoint + 2 < l ? points[(intPoint + 2) % l] : v3.add(v3.sub(points[l - 1], points[l - 2]), points[l - 1]);
      let dt0 = Math.pow(v3.distSq(p0, p1), 0.25);
      let dt1 = Math.pow(v3.distSq(p1, p2), 0.25);
      let dt2 = Math.pow(v3.distSq(p2, p3), 0.25);
      if (dt1 < 1e-4) dt1 = 1.0;
      if (dt0 < 1e-4) dt0 = dt1;
      if (dt2 < 1e-4) dt2 = dt1;
      const out = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        let t1 = (p1[k] - p0[k]) / dt0 - (p2[k] - p0[k]) / (dt0 + dt1) + (p2[k] - p1[k]) / dt1;
        let t2 = (p2[k] - p1[k]) / dt1 - (p3[k] - p1[k]) / (dt1 + dt2) + (p3[k] - p2[k]) / dt2;
        t1 *= dt1;
        t2 *= dt1;
        const c0 = p1[k], c1 = t1;
        const c2 = -3 * p1[k] + 3 * p2[k] - 2 * t1 - t2;
        const c3 = 2 * p1[k] - 2 * p2[k] + t1 + t2;
        out[k] = c0 + c1 * weight + c2 * weight * weight + c3 * weight * weight * weight;
      }
      return out;
    }

    const divisions = 200;
    const lengths = [0];
    let last = getPoint(0), sum = 0;
    for (let i = 1; i <= divisions; i++) {
      const cur = getPoint(i / divisions);
      sum += Math.sqrt(v3.distSq(cur, last));
      lengths.push(sum);
      last = cur;
    }

    function uToT(u) {
      const target = u * lengths[divisions];
      let low = 0, high = divisions, i = 0;
      while (low <= high) {
        i = Math.floor(low + (high - low) / 2);
        const comparison = lengths[i] - target;
        if (comparison < 0) low = i + 1;
        else if (comparison > 0) high = i - 1;
        else {
          high = i;
          break;
        }
      }
      i = Math.max(0, high);
      if (lengths[i] === target) return i / divisions;
      const segmentLength = lengths[i + 1] - lengths[i];
      return (i + (target - lengths[i]) / segmentLength) / divisions;
    }

    return {
      getPointAt: (u) => getPoint(uToT(u)),
      getTangentAt(u) {
        const t = uToT(u);
        const delta = 0.0001;
        const t1 = Math.max(0, t - delta), t2 = Math.min(1, t + delta);
        return v3.normalize(v3.sub(getPoint(t2), getPoint(t1)));
      }
    };
  }

  function rotateAroundAxis(v, axis, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const kxv = v3.cross(axis, v);
    const kdv = v3.dot(axis, v);
    return [
      v[0] * c + kxv[0] * s + axis[0] * kdv * (1 - c),
      v[1] * c + kxv[1] * s + axis[1] * kdv * (1 - c),
      v[2] * c + kxv[2] * s + axis[2] * kdv * (1 - c)
    ];
  }

  function tube(points, tubularSegments, radius, radialSegments) {
    const curve = catmullRomCurve(points);
    const tangents = [], normals = [], binormals = [];
    for (let i = 0; i <= tubularSegments; i++) tangents.push(curve.getTangentAt(i / tubularSegments));

    let min = Infinity;
    let n0 = [0, 0, 0];
    const tx = Math.abs(tangents[0][0]), ty = Math.abs(tangents[0][1]), tz = Math.abs(tangents[0][2]);
    if (tx <= min) { min = tx; n0 = [1, 0, 0]; }
    if (ty <= min) { min = ty; n0 = [0, 1, 0]; }
    if (tz <= min) { n0 = [0, 0, 1]; }
    const vec = v3.normalize(v3.cross(tangents[0], n0));
    normals[0] = v3.cross(tangents[0], vec);
    binormals[0] = v3.cross(tangents[0], normals[0]);
    for (let i = 1; i <= tubularSegments; i++) {
      normals[i] = normals[i - 1].slice();
      let axis = v3.cross(tangents[i - 1], tangents[i]);
      if (v3.length(axis) > Number.EPSILON) {
        axis = v3.normalize(axis);
        const theta = Math.acos(Math.min(1, Math.max(-1, v3.dot(tangents[i - 1], tangents[i]))));
        normals[i] = rotateAroundAxis(normals[i], axis, theta);
      }
      binormals[i] = v3.cross(tangents[i], normals[i]);
    }

    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= tubularSegments; i++) {
      const P = curve.getPointAt(i / tubularSegments);
      const N = normals[i], B = binormals[i];
      for (let j = 0; j <= radialSegments; j++) {
        const v = (j / radialSegments) * PI * 2;
        const sin = Math.sin(v), cos = -Math.cos(v);
        const n = v3.normalize([cos * N[0] + sin * B[0], cos * N[1] + sin * B[1], cos * N[2] + sin * B[2]]);
        nor.push(n[0], n[1], n[2]);
        pos.push(P[0] + radius * n[0], P[1] + radius * n[1], P[2] + radius * n[2]);
        uv.push(i / tubularSegments, j / radialSegments);
      }
    }
    for (let j = 1; j <= tubularSegments; j++) {
      for (let i = 1; i <= radialSegments; i++) {
        const a = (radialSegments + 1) * (j - 1) + (i - 1);
        const b = (radialSegments + 1) * j + (i - 1);
        const c = (radialSegments + 1) * j + i;
        const d = (radialSegments + 1) * (j - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
    }
    return finishGeometry(pos, nor, uv, idx);
  }

  /* A point cloud: xyz per point plus two per-point values (seed, size). Drawn as gl.POINTS. */
  function points(positions, attribs) {
    return {
      isPoints: true,
      positions: new Float32Array(positions),
      uvs: new Float32Array(attribs),
      count: positions.length / 3
    };
  }

  function rotateZ(geometry, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const rot = (arr) => {
      for (let i = 0; i < arr.length; i += 3) {
        const x = arr[i], y = arr[i + 1];
        arr[i] = x * c - y * s;
        arr[i + 1] = x * s + y * c;
      }
    };
    rot(geometry.positions);
    rot(geometry.normals);
    const p = geometry.center;
    geometry.center = [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
    return geometry;
  }

  /* ------------------------------------------------------------------ */
  /* Ray casting (Möller–Trumbore, two-sided)                            */
  /* ------------------------------------------------------------------ */
  const _inv = new Float32Array(16);

  function rayTriangle(o, d, P, ia, ib, ic) {
    const ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2];
    const e1x = P[ib * 3] - ax, e1y = P[ib * 3 + 1] - ay, e1z = P[ib * 3 + 2] - az;
    const e2x = P[ic * 3] - ax, e2y = P[ic * 3 + 1] - ay, e2z = P[ic * 3 + 2] - az;
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) return false;
    const inv = 1 / det;
    const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az;
    const u = (tx * px + ty * py + tz * pz) * inv;
    if (u < 0 || u > 1) return false;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv;
    if (v < 0 || u + v > 1) return false;
    return (e2x * qx + e2y * qy + e2z * qz) * inv > 0;
  }

  function raycast(origin, dir, meshes) {
    for (const mesh of meshes) {
      if (!m4.invert(_inv, mesh.world)) continue;
      const o = m4.transformPoint(_inv, origin);
      const d = m4.transformDir(_inv, dir);
      const g = mesh.geometry;
      const oc = v3.sub(o, g.center);
      const a = v3.dot(d, d), b = 2 * v3.dot(oc, d), c = v3.dot(oc, oc) - g.radius * g.radius;
      if (b * b - 4 * a * c < 0) continue;
      const I = g.indices;
      for (let i = 0; i < I.length; i += 3) {
        if (rayTriangle(o, d, g.positions, I[i], I[i + 1], I[i + 2])) return true;
      }
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* Orbit controls (subset of three/addons/controls/OrbitControls.js)   */
  /* ------------------------------------------------------------------ */
  class OrbitControls {
    constructor(dom, position, target) {
      this.dom = dom;
      this.target = target.slice();
      this.enableDamping = true;
      this.dampingFactor = 0.05;
      this.rotateSpeed = 1;
      this.zoomSpeed = 1;
      this.minDistance = 0;
      this.maxDistance = Infinity;
      this.minPolarAngle = 0;
      this.maxPolarAngle = PI;
      this.minAzimuthAngle = -Infinity;
      this.maxAzimuthAngle = Infinity;
      const off = v3.sub(position, target);
      const radius = v3.length(off);
      this.spherical = {
        radius,
        theta: Math.atan2(off[0], off[2]),
        phi: Math.acos(Math.min(1, Math.max(-1, off[1] / radius)))
      };
      this.delta = { theta: 0, phi: 0 };
      this.scale = 1;
      this.position = position.slice();
      this.pointers = new Map();
      this.pinchDistance = 0;
      this._bind();
    }

    _bind() {
      const dom = this.dom;
      dom.addEventListener('contextmenu', (e) => e.preventDefault());
      dom.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        try { dom.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointers.size === 2) this.pinchDistance = this._pinch();
      });
      dom.addEventListener('pointermove', (e) => {
        const p = this.pointers.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX;
        p.y = e.clientY;
        if (this.pointers.size === 1) {
          const h = dom.clientHeight || 1;
          this.delta.theta -= (2 * PI * dx * this.rotateSpeed) / h;
          this.delta.phi -= (2 * PI * dy * this.rotateSpeed) / h;
        } else if (this.pointers.size === 2) {
          const dist = this._pinch();
          if (this.pinchDistance > 0 && dist > 0) this.scale /= Math.pow(dist / this.pinchDistance, this.zoomSpeed);
          this.pinchDistance = dist;
        }
      });
      const end = (e) => {
        this.pointers.delete(e.pointerId);
        try { dom.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        if (this.pointers.size === 2) this.pinchDistance = this._pinch();
      };
      dom.addEventListener('pointerup', end);
      dom.addEventListener('pointercancel', end);
      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 16;
        else if (e.deltaMode === 2) dy *= 100;
        if (e.ctrlKey) dy *= 10;
        const s = Math.pow(0.95, this.zoomSpeed * Math.abs(dy * 0.01));
        if (dy < 0) this.scale *= s;
        else if (dy > 0) this.scale /= s;
      }, { passive: false });
    }

    _pinch() {
      const pts = [...this.pointers.values()];
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    /* Responsive framing: scale the whole zoom range, keeping the user's zoom ratio. */
    setDistanceScale(baseRadius, baseMin, baseMax, k) {
      const prevK = this._k || k;
      this._k = k;
      this.minDistance = baseMin * k;
      this.maxDistance = baseMax * k;
      if (!this._scaled) {
        this.spherical.radius = baseRadius * k;
        this._scaled = true;
      } else {
        this.spherical.radius *= k / prevK;
      }
      this.spherical.radius = Math.min(this.maxDistance, Math.max(this.minDistance, this.spherical.radius));
    }

    update() {
      const s = this.spherical;
      if (this.enableDamping) {
        s.theta += this.delta.theta * this.dampingFactor;
        s.phi += this.delta.phi * this.dampingFactor;
      } else {
        s.theta += this.delta.theta;
        s.phi += this.delta.phi;
      }
      if (isFinite(this.minAzimuthAngle) && isFinite(this.maxAzimuthAngle)) {
        s.theta = Math.max(this.minAzimuthAngle, Math.min(this.maxAzimuthAngle, s.theta));
      }
      s.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, s.phi));
      s.phi = Math.max(1e-6, Math.min(PI - 1e-6, s.phi));
      s.radius = Math.max(this.minDistance, Math.min(this.maxDistance, s.radius * this.scale));
      const sinPhi = Math.sin(s.phi);
      this.position[0] = this.target[0] + s.radius * sinPhi * Math.sin(s.theta);
      this.position[1] = this.target[1] + s.radius * Math.cos(s.phi);
      this.position[2] = this.target[2] + s.radius * sinPhi * Math.cos(s.theta);
      if (this.enableDamping) {
        this.delta.theta *= 1 - this.dampingFactor;
        this.delta.phi *= 1 - this.dampingFactor;
      } else {
        this.delta.theta = 0;
        this.delta.phi = 0;
      }
      this.scale = 1;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Shaders                                                             */
  /* ------------------------------------------------------------------ */
  const HEADER = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';

  const PBR_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMat;
uniform mat4 uShadowMat;
out vec3 vWorldPos;
out vec3 vNormal;
out float vFogDepth;
out vec4 vShadowCoord;
void main() {
  vec4 wp = uModel * vec4(aPosition, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(uNormalMat * aNormal);
  vec4 mv = uView * wp;
  vFogDepth = -mv.z;
  vShadowCoord = uShadowMat * wp;
  gl_Position = uProj * mv;
}`;

  const PBR_FS = HEADER + `
precision highp sampler2DShadow;
#define PI 3.141592653589793
#define RECIPROCAL_PI 0.3183098861837907
#define EPSILON 1e-6
in vec3 vWorldPos;
in vec3 vNormal;
in float vFogDepth;
in vec4 vShadowCoord;
uniform vec3 uCameraPos;
uniform vec3 uColor;
uniform float uMetalness;
uniform float uRoughness;
uniform float uClearcoat;
uniform float uClearcoatRoughness;
uniform vec3 uEmissive;
uniform float uEnvIntensity;
uniform sampler2D uEnvMap;
uniform float uEnvLevels;
uniform vec2 uEnvSize;
uniform float uEnvEncoded;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform vec3 uDirColor;
uniform vec3 uDirDir;
uniform sampler2DShadow uShadowMap;
uniform float uShadowTexel;
uniform float uShadowBias;
uniform float uReceiveShadow;
uniform vec3 uPointPos[3];
uniform vec3 uPointColor[3];
uniform float uPointDistance[3];
uniform float uPointDecay[3];
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 fragColor;

float pow2(float x) { return x * x; }
float pow4(float x) { float x2 = x * x; return x2 * x2; }

vec3 F_Schlick(vec3 f0, float f90, float dotVH) {
  float fresnel = exp2((-5.55473 * dotVH - 6.98316) * dotVH);
  return f0 * (1.0 - fresnel) + f90 * fresnel;
}
float V_GGX_SmithCorrelated(float alpha, float dotNL, float dotNV) {
  float a2 = pow2(alpha);
  float gv = dotNL * sqrt(a2 + (1.0 - a2) * pow2(dotNV));
  float gl = dotNV * sqrt(a2 + (1.0 - a2) * pow2(dotNL));
  return 0.5 / max(gv + gl, EPSILON);
}
float D_GGX(float alpha, float dotNH) {
  float a2 = pow2(alpha);
  float denom = pow2(dotNH) * (a2 - 1.0) + 1.0;
  return RECIPROCAL_PI * a2 / pow2(denom);
}
vec3 BRDF_GGX(vec3 L, vec3 V, vec3 N, vec3 f0, float f90, float roughness) {
  float alpha = pow2(roughness);
  vec3 H = normalize(L + V);
  float dotNL = clamp(dot(N, L), 0.0, 1.0);
  float dotNV = clamp(dot(N, V), 0.0, 1.0);
  float dotNH = clamp(dot(N, H), 0.0, 1.0);
  float dotVH = clamp(dot(V, H), 0.0, 1.0);
  return F_Schlick(f0, f90, dotVH) * (V_GGX_SmithCorrelated(alpha, dotNL, dotNV) * D_GGX(alpha, dotNH));
}
vec2 DFGApprox(vec3 N, vec3 V, float roughness) {
  float dotNV = clamp(dot(N, V), 0.0, 1.0);
  const vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022);
  const vec4 c1 = vec4(1.0, 0.0425, 1.04, -0.04);
  vec4 r = roughness * c0 + c1;
  float a004 = min(r.x * r.x, exp2(-9.28 * dotNV)) * r.x + r.y;
  return vec2(-1.04, 1.04) * a004 + r.zw;
}

vec3 envLevel(vec2 uv, float level) {
  float v = clamp(uv.y, 0.5 / uEnvSize.y, 1.0 - 0.5 / uEnvSize.y);
  vec3 c = texture(uEnvMap, vec2(uv.x, (level + v) / uEnvLevels)).rgb;
  if (uEnvEncoded > 0.5) c = pow(c, vec3(2.2)) * 4.0;
  return c;
}
vec3 sampleEnv(vec3 dir, float roughness) {
  dir = normalize(dir);
  vec2 uv = vec2(atan(dir.z, dir.x) * (0.5 * RECIPROCAL_PI) + 0.5, acos(clamp(dir.y, -1.0, 1.0)) * RECIPROCAL_PI);
  float lvl = clamp(roughness, 0.0, 1.0) * (uEnvLevels - 1.0);
  float l0 = floor(lvl);
  float l1 = min(l0 + 1.0, uEnvLevels - 1.0);
  return mix(envLevel(uv, l0), envLevel(uv, l1), lvl - l0);
}

float getShadow() {
  vec3 sc = vShadowCoord.xyz / vShadowCoord.w;
  sc.z += uShadowBias;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  float s = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      s += texture(uShadowMap, vec3(sc.xy + vec2(float(x), float(y)) * uShadowTexel, sc.z));
    }
  }
  return s / 9.0;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  vec3 dxy = max(abs(dFdx(N)), abs(dFdy(N)));
  float geometryRoughness = max(max(dxy.x, dxy.y), dxy.z);
  float roughness = min(max(uRoughness, 0.0525) + geometryRoughness, 1.0);
  float ccRough = min(max(uClearcoatRoughness, 0.0525) + geometryRoughness, 1.0);
  vec3 diffuseColor = uColor * (1.0 - uMetalness);
  vec3 specColor = mix(vec3(0.04), uColor, uMetalness);
  const float specF90 = 1.0;
  const vec3 ccF0 = vec3(0.04);
  const float ccF90 = 1.0;

  vec3 directDiffuse = vec3(0.0);
  vec3 directSpecular = vec3(0.0);
  vec3 ccSpecDirect = vec3(0.0);

  {
    vec3 L = uDirDir;
    vec3 col = uDirColor;
    if (uReceiveShadow > 0.5) col *= getShadow();
    vec3 irr = clamp(dot(N, L), 0.0, 1.0) * col;
    ccSpecDirect += irr * BRDF_GGX(L, V, N, ccF0, ccF90, ccRough);
    directSpecular += irr * BRDF_GGX(L, V, N, specColor, specF90, roughness);
    directDiffuse += irr * diffuseColor * RECIPROCAL_PI;
  }
  for (int i = 0; i < 3; i++) {
    vec3 lv = uPointPos[i] - vWorldPos;
    float d = max(length(lv), 1e-4);
    vec3 L = lv / d;
    float falloff = 1.0 / max(pow(d, uPointDecay[i]), 0.01);
    if (uPointDistance[i] > 0.0) falloff *= pow2(clamp(1.0 - pow4(d / uPointDistance[i]), 0.0, 1.0));
    vec3 irr = clamp(dot(N, L), 0.0, 1.0) * uPointColor[i] * falloff;
    ccSpecDirect += irr * BRDF_GGX(L, V, N, ccF0, ccF90, ccRough);
    directSpecular += irr * BRDF_GGX(L, V, N, specColor, specF90, roughness);
    directDiffuse += irr * diffuseColor * RECIPROCAL_PI;
  }

  vec3 hemiIrradiance = mix(uHemiGround, uHemiSky, 0.5 * N.y + 0.5);
  vec3 indirectDiffuse = hemiIrradiance * diffuseColor * RECIPROCAL_PI;

  vec3 iblIrradiance = PI * sampleEnv(N, 1.0) * uEnvIntensity;
  vec3 R = normalize(mix(reflect(-V, N), N, roughness * roughness));
  vec3 radiance = sampleEnv(R, roughness) * uEnvIntensity;
  vec3 Rcc = normalize(mix(reflect(-V, N), N, ccRough * ccRough));
  vec3 ccRadiance = sampleEnv(Rcc, ccRough) * uEnvIntensity;

  vec2 fabcc = DFGApprox(N, V, ccRough);
  vec3 ccSpecIndirect = ccRadiance * (ccF0 * fabcc.x + ccF90 * fabcc.y);

  vec2 fab = DFGApprox(N, V, roughness);
  vec3 FssEss = specColor * fab.x + specF90 * fab.y;
  float Ess = fab.x + fab.y;
  float Ems = 1.0 - Ess;
  vec3 Favg = specColor + (1.0 - specColor) * 0.047619;
  vec3 Fms = FssEss * Favg / (1.0 - Ems * Favg);
  vec3 singleScatter = FssEss;
  vec3 multiScatter = Fms * Ems;
  vec3 totalScatter = singleScatter + multiScatter;
  vec3 diffuseIBL = diffuseColor * (1.0 - max(max(totalScatter.r, totalScatter.g), totalScatter.b));
  vec3 cosineIrradiance = iblIrradiance * RECIPROCAL_PI;
  vec3 indirectSpecular = radiance * singleScatter + multiScatter * cosineIrradiance;
  indirectDiffuse += diffuseIBL * cosineIrradiance;

  vec3 outgoing = directDiffuse + indirectDiffuse + directSpecular + indirectSpecular + uEmissive;
  if (uClearcoat > 0.0) {
    vec3 Fcc = F_Schlick(ccF0, ccF90, clamp(dot(N, V), 0.0, 1.0));
    outgoing = outgoing * (1.0 - uClearcoat * Fcc) + (ccSpecDirect + ccSpecIndirect) * uClearcoat;
  }
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
  fragColor = vec4(mix(outgoing, uFogColor, fogFactor), 1.0);
}`;

  const BASIC_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec2 aUv;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec2 uUvRepeat;
out vec2 vUv;
out float vFogDepth;
void main() {
  vUv = aUv * uUvRepeat;
  vec4 mv = uView * uModel * vec4(aPosition, 1.0);
  vFogDepth = -mv.z;
  gl_Position = uProj * mv;
}`;

  const SPRITE_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec2 aUv;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec3 uCenter;
uniform vec2 uScale;
out vec2 vUv;
out float vFogDepth;
void main() {
  vec4 mv = uView * vec4(uCenter, 1.0);
  mv.xy += aPosition.xy * uScale;
  vUv = aUv;
  vFogDepth = -mv.z;
  gl_Position = uProj * mv;
}`;

  const BASIC_FS = HEADER + `
in vec2 vUv;
in float vFogDepth;
uniform vec3 uColor;
uniform float uOpacity;
uniform sampler2D uMap;
uniform float uUseMap;
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 fragColor;
void main() {
  vec4 c = vec4(uColor, uOpacity);
  if (uUseMap > 0.5) c *= texture(uMap, vUv);
  float f = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
  c.rgb = mix(c.rgb, uFogColor, f);
  fragColor = c;
}`;

  const DEPTH_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
uniform mat4 uModel;
uniform mat4 uLightVP;
void main() { gl_Position = uLightVP * uModel * vec4(aPosition, 1.0); }`;

  const DEPTH_FS = HEADER + `
void main() {}`;

  const QUAD_VS = HEADER + `
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  /* GGX-prefiltered equirect atlas of the studio light boxes (what PMREM produced). */
  const PREFILTER_FS = HEADER + `
#define PI 3.141592653589793
in vec2 vUv;
uniform float uRoughness;
uniform int uSamples;
uniform vec2 uSize;
uniform float uLevel;
uniform float uEncode;
uniform vec3 uBg;
uniform vec3 uPC[3];
uniform vec3 uPN[3];
uniform vec3 uPU[3];
uniform vec3 uPV[3];
uniform vec2 uPH[3];
uniform vec3 uPCol[3];
out vec4 fragColor;

vec3 envRadiance(vec3 d) {
  float best = 1e9;
  vec3 col = uBg;
  for (int i = 0; i < 3; i++) {
    float dn = dot(d, uPN[i]);
    if (abs(dn) < 1e-5) continue;
    float t = dot(uPC[i], uPN[i]) / dn;
    if (t <= 0.1 || t >= best) continue;
    vec3 p = d * t - uPC[i];
    if (abs(dot(p, uPU[i])) <= uPH[i].x && abs(dot(p, uPV[i])) <= uPH[i].y) {
      best = t;
      col = uPCol[i];
    }
  }
  return col;
}
float radicalInverse(uint bits) {
  bits = (bits << 16u) | (bits >> 16u);
  bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
  bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
  bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
  bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
  return float(bits) * 2.3283064365386963e-10;
}
void main() {
  float u = gl_FragCoord.x / uSize.x;
  float v = (gl_FragCoord.y - uLevel * uSize.y) / uSize.y;
  float phi = (u - 0.5) * 2.0 * PI;
  float theta = v * PI;
  vec3 N = vec3(sin(theta) * cos(phi), cos(theta), sin(theta) * sin(phi));
  vec3 up = abs(N.y) < 0.999 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 T = normalize(cross(up, N));
  vec3 B = cross(N, T);
  float a = uRoughness * uRoughness;
  vec3 sum = vec3(0.0);
  float w = 0.0;
  for (int i = 0; i < 2048; i++) {
    if (i >= uSamples) break;
    float xi1 = float(i) / float(uSamples);
    float xi2 = radicalInverse(uint(i));
    float ph = 2.0 * PI * xi1;
    float cosT = sqrt((1.0 - xi2) / (1.0 + (a * a - 1.0) * xi2));
    float sinT = sqrt(max(0.0, 1.0 - cosT * cosT));
    vec3 H = normalize(T * (cos(ph) * sinT) + B * (sin(ph) * sinT) + N * cosT);
    vec3 L = normalize(2.0 * dot(N, H) * H - N);
    float nl = dot(N, L);
    if (nl > 0.0) {
      sum += envRadiance(L) * nl;
      w += nl;
    }
  }
  vec3 c = sum / max(w, 1e-4);
  if (uEncode > 0.5) c = pow(clamp(c / 4.0, 0.0, 1.0), vec3(1.0 / 2.2));
  fragColor = vec4(c, 1.0);
}`;

  const HIGHPASS_FS = HEADER + `
in vec2 vUv;
uniform sampler2D uTex;
uniform float uThreshold;
uniform float uSmoothWidth;
out vec4 fragColor;
void main() {
  vec4 texel = texture(uTex, vUv);
  float v = dot(texel.rgb, vec3(0.299, 0.587, 0.114));
  fragColor = mix(vec4(0.0), texel, smoothstep(uThreshold, uThreshold + uSmoothWidth, v));
}`;

  const BLUR_FS = HEADER + `
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uInvSize;
uniform vec2 uDir;
uniform int uRadius;
uniform float uCoef[11];
out vec4 fragColor;
void main() {
  float weightSum = uCoef[0];
  vec3 sum = texture(uTex, vUv).rgb * weightSum;
  for (int i = 1; i < 11; i++) {
    if (i >= uRadius) break;
    float w = uCoef[i];
    vec2 o = uDir * uInvSize * float(i);
    sum += (texture(uTex, vUv + o).rgb + texture(uTex, vUv - o).rgb) * w;
    weightSum += 2.0 * w;
  }
  fragColor = vec4(sum / weightSum, 1.0);
}`;

  const FINAL_FS = HEADER + `
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uB0;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uB3;
uniform sampler2D uB4;
uniform float uBloom;
uniform float uExposure;
out vec4 fragColor;
vec3 RRTAndODTFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 ACESFilmic(vec3 color) {
  const mat3 ACESInputMat = mat3(
    vec3(0.59719, 0.07600, 0.02840),
    vec3(0.35458, 0.90834, 0.13383),
    vec3(0.04823, 0.01566, 0.83777)
  );
  const mat3 ACESOutputMat = mat3(
    vec3(1.60475, -0.10208, -0.00327),
    vec3(-0.53108, 1.10813, -0.07276),
    vec3(-0.07367, -0.00605, 1.07602)
  );
  color *= uExposure / 0.6;
  color = ACESInputMat * color;
  color = RRTAndODTFit(color);
  color = ACESOutputMat * color;
  return clamp(color, 0.0, 1.0);
}
vec3 linearToSRGB(vec3 c) {
  return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
}
void main() {
  vec3 c = texture(uScene, vUv).rgb;
  c += uBloom * (texture(uB0, vUv).rgb + texture(uB1, vUv).rgb + texture(uB2, vUv).rgb + texture(uB3, vUv).rgb + texture(uB4, vUv).rgb);
  c = linearToSRGB(ACESFilmic(c));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - 0.5) / 255.0;
  fragColor = vec4(c, 1.0);
}`;

  /* ------------------------------------------------------------------ */
  /* Crystal ball: glass shell + inner mist (screen-space refraction)    */
  /* ------------------------------------------------------------------ */
  const GLASS_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMat;
out vec3 vWorldPos;
out vec3 vNormal;
out float vFogDepth;
void main() {
  vec4 wp = uModel * vec4(aPosition, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(uNormalMat * aNormal);
  vec4 mv = uView * wp;
  vFogDepth = -mv.z;
  gl_Position = uProj * mv;
}`;

  const GLASS_FS = HEADER + `
#define PI 3.141592653589793
#define RECIPROCAL_PI 0.3183098861837907
#define EPSILON 1e-6
in vec3 vWorldPos;
in vec3 vNormal;
in float vFogDepth;
uniform vec3 uCameraPos;
uniform mat4 uView;
uniform sampler2D uEnvMap;
uniform float uEnvLevels;
uniform vec2 uEnvSize;
uniform float uEnvEncoded;
uniform float uEnvIntensity;
uniform sampler2D uGrab;
uniform vec2 uInvRes;
uniform vec3 uDirColor;
uniform vec3 uDirDir;
uniform vec3 uPointPos[3];
uniform vec3 uPointColor[3];
uniform float uPointDistance[3];
uniform float uPointDecay[3];
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uBackFace;   // 1 = inner wall (drawn before the grab), 0 = outer wall
uniform vec3 uCenter;      // sphere centre (world)
uniform float uRadius;     // sphere radius (world)
uniform mat3 uToLocal;     // world -> sphere-local rotation
uniform vec3 uCoreHalf;    // half extents of the inner wheel's box (radius = 1 units)
uniform float uLens;       // sphere radius on screen, in uv-y units
uniform float uRefraction;
uniform float uReflect;
uniform float uTime;
uniform float uPhase;      // slow drift angle
uniform float uTurb;       // turbulence clock (faster while the wheel's draught blows)
uniform float uSpin;       // accumulated draught from the wheel
uniform float uGust;       // current strength of the draught
uniform float uGlow;       // aura strength
uniform float uMist;
uniform vec3 uGlowBlue;
uniform vec3 uGlowGold;
uniform float uFlash;      // gold flare when the answer lands (0..1)
uniform vec3 uSmokeViolet;
uniform vec3 uTint;
out vec4 fragColor;

float pow2(float x) { return x * x; }
float pow4(float x) { float x2 = x * x; return x2 * x2; }
vec3 F_Schlick(vec3 f0, float f90, float dotVH) {
  float fresnel = exp2((-5.55473 * dotVH - 6.98316) * dotVH);
  return f0 * (1.0 - fresnel) + f90 * fresnel;
}
float V_GGX_SmithCorrelated(float alpha, float dotNL, float dotNV) {
  float a2 = pow2(alpha);
  float gv = dotNL * sqrt(a2 + (1.0 - a2) * pow2(dotNV));
  float gl = dotNV * sqrt(a2 + (1.0 - a2) * pow2(dotNL));
  return 0.5 / max(gv + gl, EPSILON);
}
float D_GGX(float alpha, float dotNH) {
  float a2 = pow2(alpha);
  float denom = pow2(dotNH) * (a2 - 1.0) + 1.0;
  return RECIPROCAL_PI * a2 / pow2(denom);
}
vec3 BRDF_GGX(vec3 L, vec3 V, vec3 N, vec3 f0, float roughness) {
  float alpha = pow2(roughness);
  vec3 H = normalize(L + V);
  float dotNL = clamp(dot(N, L), 0.0, 1.0);
  float dotNV = clamp(dot(N, V), 0.0, 1.0);
  float dotNH = clamp(dot(N, H), 0.0, 1.0);
  float dotVH = clamp(dot(V, H), 0.0, 1.0);
  return F_Schlick(f0, 1.0, dotVH) * (V_GGX_SmithCorrelated(alpha, dotNL, dotNV) * D_GGX(alpha, dotNH));
}
vec3 envLevel(vec2 uv, float level) {
  float v = clamp(uv.y, 0.5 / uEnvSize.y, 1.0 - 0.5 / uEnvSize.y);
  vec3 c = texture(uEnvMap, vec2(uv.x, (level + v) / uEnvLevels)).rgb;
  if (uEnvEncoded > 0.5) c = pow(c, vec3(2.2)) * 4.0;
  return c;
}
vec3 sampleEnv(vec3 dir, float roughness) {
  dir = normalize(dir);
  vec2 uv = vec2(atan(dir.z, dir.x) * (0.5 * RECIPROCAL_PI) + 0.5, acos(clamp(dir.y, -1.0, 1.0)) * RECIPROCAL_PI);
  float lvl = clamp(roughness, 0.0, 1.0) * (uEnvLevels - 1.0);
  float l0 = floor(lvl);
  float l1 = min(l0 + 1.0, uEnvLevels - 1.0);
  return mix(envLevel(uv, l0), envLevel(uv, l1), lvl - l0);
}
float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
uniform highp sampler3D uNoise3D;   // 64^3 random lattice, linear + repeat
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise3D, (i + f + 0.5) * (1.0 / 64.0)).r;
}
float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}

/* a rectangular studio softbox seen in direction R (yaw/pitch window with soft edges) */
float softbox(vec3 R, float yaw0, float pitch0, float hw, float hh) {
  float yaw = atan(R.x, R.z);
  float pitch = asin(clamp(R.y, -1.0, 1.0));
  float dx = abs(yaw - yaw0) - hw;
  float dy = abs(pitch - pitch0) - hh;
  return (1.0 - smoothstep(-0.02, 0.02, dx)) * (1.0 - smoothstep(-0.03, 0.03, dy));
}
/* a large rounded studio window (the big highlight of a product shot) */
float studioWindow(vec3 R, float yaw0, float pitch0, vec2 halfSize, float corner) {
  vec2 d = abs(vec2(atan(R.x, R.z) - yaw0, asin(clamp(R.y, -1.0, 1.0)) - pitch0)) - halfSize + corner;
  float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - corner;
  return 1.0 - smoothstep(-0.03, 0.02, sd);
}

/* where inner smoke now at p was before c units of draught: carried round the axle (x),
   fastest next to the wheel (top moves toward the viewer, the front face downward) */
vec3 axleUpstream(vec3 p, float c) {
  float d2 = dot(p.yz, p.yz);
  float a = -c * 1.25 / (0.3 + d2 * 2.5);
  float cs = cos(a), sn = sin(a);
  return vec3(p.x, cs * p.y - sn * p.z, sn * p.y + cs * p.z);
}
/* silky filaments of the inner smoke: (unused, filament, veil, colour mix) */
vec4 mistSample(vec3 p, float r) {
  vec3 q = vec3(p.x, p.y * 4.2, p.z);
  float ang = r * 2.6 + uPhase * 0.3;
  float cs = cos(ang), sn = sin(ang);
  q = vec3(cs * q.x - sn * q.z, q.y, sn * q.x + cs * q.z);
  vec3 warp = vec3(vnoise(q * 1.3 + vec3(3.1, uTurb * 0.05, 0.0)), vnoise(q * 1.3 + vec3(-uTurb * 0.04, 7.7, 1.3)), 0.0);
  float n = fbm(q * 2.5 + warp * (1.8 + uGust * 1.2) + vec3(0.0, -uTurb * 0.2, uTurb * 0.04)) / 0.875;
  float ridge = 1.0 - abs(2.0 * n - 1.0);
  return vec4(0.0, pow(ridge, 9.0), smoothstep(0.58, 0.8, n) * 0.13, warp.x);
}

/* specular glints of the studio key light and the point lights */
vec3 glints(vec3 N, vec3 V, float rough) {
  vec3 s = uDirColor * clamp(dot(N, uDirDir), 0.0, 1.0) * BRDF_GGX(uDirDir, V, N, vec3(0.04), rough);
  for (int i = 0; i < 3; i++) {
    vec3 lv = uPointPos[i] - vWorldPos;
    float d = max(length(lv), 1e-4);
    vec3 L = lv / d;
    float falloff = 1.0 / max(pow(d, uPointDecay[i]), 0.01);
    if (uPointDistance[i] > 0.0) falloff *= pow2(clamp(1.0 - pow4(d / uPointDistance[i]), 0.0, 1.0));
    s += uPointColor[i] * falloff * clamp(dot(N, L), 0.0, 1.0) * BRDF_GGX(L, V, N, vec3(0.04), rough);
  }
  return s;
}

void main() {
  vec3 V = normalize(uCameraPos - vWorldPos);
  vec3 N = normalize(vNormal);
  vec3 local = uToLocal * (vWorldPos - uCenter) / uRadius;
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);

  if (uBackFace > 0.5) {
    // inner surface of the far wall: faint mirrored studio light + a rim of aura
    N = -N;
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
    vec3 refl = sampleEnv(reflect(-V, N), 0.05) * uEnvIntensity * F * 0.32 * uReflect;
    // (no point-light glints on the inner wall: they showed as small hard white squares)
    float edge = pow(1.0 - ndv, 2.5);
    vec3 aura = mix(uGlowBlue, uGlowGold, 0.5 + 0.5 * sin(atan(local.y, local.x) * 2.0 + uPhase * 1.3)) * edge * 0.18 * uGlow;
    aura = mix(aura, uGlowGold * vec3(1.0, 0.78, 0.42) * edge * 0.6, uFlash);
    fragColor = vec4((refl + aura) * (1.0 - fog), 1.0);
    return;
  }

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float edge = 1.0 - ndv;

  /* refraction: a thick glass shell bends the view toward the centre near the rim */
  vec3 Nv = normalize((uView * vec4(N, 0.0)).xyz);
  vec2 uv = gl_FragCoord.xy * uInvRes;
  vec2 aspect = vec2(uInvRes.x / uInvRes.y, 1.0);
  vec2 off = Nv.xy * aspect * uLens * uRefraction * (0.06 + 0.94 * pow(edge, 2.2));
  vec3 refr = vec3(
    texture(uGrab, uv - off * 0.88).r,
    texture(uGrab, uv - off).g,
    texture(uGrab, uv - off * 1.13).b);
  refr *= mix(vec3(1.0), uTint, 0.18 + 0.82 * pow(edge, 1.6));

  /* volumetric mist inside the ball: swirling blue & gold, thinner in front of the wheel */
  vec3 ro = uToLocal * (uCameraPos - uCenter) / uRadius;
  vec3 rd = normalize(uToLocal * (vWorldPos - uCameraPos));
  float b = dot(ro, rd);
  float h = b * b - (dot(ro, ro) - 1.0);
  vec3 mist = vec3(0.0);
  if (h > 0.0 && uMist > 0.0) {
    float sq = sqrt(h);
    float t0 = max(-b - sq, 0.0);
    float t1 = -b + sq;
    const int STEPS = 14;
    float dt = (t1 - t0) / float(STEPS);
    float minD = 10.0;
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    // two staggered phases of the draught round the axle (see the smoke cards)
    const float P = 1.1;
    float ca = fract(uSpin / P), cb = fract(uSpin / P + 0.5);
    float wa = 1.0 - abs(2.0 * ca - 1.0);
    float wb = 1.0 - wa;
    float wn = 1.0 / sqrt(wa * wa + wb * wb);   // contrast-preserving blend (see the smoke cards)
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * (t0 + (float(i) + jitter) * dt);
      // the wheel (a cylinder along x) is opaque: stop there, and remember how close the ray came
      float sdCore = max(length(p.yz) - uCoreHalf.y, abs(p.x) - uCoreHalf.x);
      if (sdCore < 0.0) { minD = 0.0; break; }
      minD = min(minD, sdCore);
      float r = length(p);
      vec4 A = mistSample(axleUpstream(p, ca * P), r);
      vec4 B = mistSample(axleUpstream(p, cb * P), r);
      vec4 M = (A * wa + B * wb) * wn;
      float fil = M.y, veil = M.z, warpX = M.w;
      float shell = smoothstep(1.0, 0.82, r) * smoothstep(0.32, 0.62, r);
      float core = exp(-r * r * 4.0);
      vec3 low = p - vec3(0.0, -0.78, 0.12);
      float ember = exp(-dot(low, low) * 9.0);       // a light low inside the ball, lighting the smoke above it
      float dens = (fil * 1.7 + veil * 0.7) * shell * (0.55 + ember * 1.2 + smoothstep(0.2, -0.9, p.y) * 0.3) + core * 0.08 + ember * 0.35;
      vec3 tint = mix(uGlowBlue, uSmokeViolet, smoothstep(0.3, 0.8, warpX));
      vec3 col = mix(tint, vec3(0.9, 0.94, 1.0), clamp(0.35 + fil * 0.5 + ember, 0.0, 1.0));   // silvery-white smoke
      col = mix(col, uGlowGold * 1.3, smoothstep(0.62, 0.2, r) * 0.8);
      col = mix(col, uGlowGold * vec3(1.0, 0.78, 0.42) * 1.4, uFlash * 0.75);      // the smoke catches the gold flare
      mist += col * dens * dt;
    }
    mist *= mix(0.3, 1.0 + uFlash * 0.4, smoothstep(0.0, 0.22, minD));   // thinner in front of the answer
    mist *= uMist * uGlow;
  }

  /* reflections: studio softboxes in the polished surface + sharp light glints */
  float F = 0.045 + 0.955 * pow(edge, 5.0);
  vec3 R = reflect(-V, N);
  vec3 refl = sampleEnv(R, 0.03) * uEnvIntensity * F * uReflect;
  // photo-studio light: a wide box overhead-right (the tall white strip at the left was removed on request)
  refl += vec3(1.0, 0.97, 0.92) * studioWindow(R, 1.32, 0.78, vec2(0.36, 0.27), 0.12) * 24.0 * F;
  // rim crescents (solid crystal catches the light behind it at the edges)
  refl += (vec3(0.78, 0.88, 1.0) * softbox(R, -2.3, 0.05, 0.34, 0.95)
         + vec3(1.0, 0.9, 0.75) * softbox(R, 2.3, 0.15, 0.34, 0.95)) * F * 2.6;
  vec3 spec = vec3(0.0); // point-light glints removed on request (small hard white squares on the glass)

  /* the aura hugging the rim, drifting between blue and gold */
  float hue = 0.5 + 0.5 * sin(atan(local.y, local.x) * 2.0 - uPhase * 1.3 + local.z * 2.0);
  // deep gold for the flare: bright gold turns white after tone mapping, so it stays rich
  vec3 flareGold = uGlowGold * vec3(1.0, 0.78, 0.42);
  vec3 rim = mix(mix(uGlowBlue, uGlowGold, hue), flareGold * 1.6, uFlash) * pow(edge, 3.0) * (0.55 + uFlash * 1.6) * uGlow;
  vec3 flare = flareGold * uFlash * (0.03 + 0.55 * pow(edge, 2.5));   // the glass itself glows gold, mostly at the rim

  /* fine glitter in the glass, so the shell reads as made of tiny particles */
  vec3 cell = floor(local * 150.0);
  float sparkle = step(0.999, hash13(cell + floor(uTime * 3.0 + hash13(cell * 1.7) * 3.0)));
  vec3 glitter = mix(uGlowGold, vec3(1.0), 0.5) * sparkle * 1.1 * uGlow * (0.15 + 0.85 * edge) * (1.0 + uFlash * 2.0);

  vec3 add = refl + spec + mist + rim + flare + glitter;
  fragColor = vec4(refr * (1.0 - F) + add * (1.0 - fog), 1.0);
}`;

  /* Smoke wisps: a camera-facing card around the ball, filled with curling, domain-warped noise */
  const SMOKE_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec3 uCenter;
uniform vec2 uScale;
uniform float uDepthOffset;
out vec2 vP;
out vec2 vQuad;
void main() {
  vec4 mv = uView * vec4(uCenter, 1.0);
  mv.z += uDepthOffset;
  vP = aPosition.xy * uScale;
  vQuad = aPosition.xy * 2.0;
  mv.xy += vP;
  gl_Position = uProj * mv;
}`;

  const SMOKE_FS = HEADER + `
in vec2 vP;
in vec2 vQuad;
uniform float uInvR;
uniform float uTime;
uniform float uPhase;
uniform float uIntensity;
uniform float uSeed;
uniform float uFront;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uTurb;      // turbulence clock: runs faster while the draught blows
uniform float uSpin;      // accumulated draught from the spinning wheel
uniform float uGust;      // current, lagging strength of the draught (0..1.4)
uniform float uFlowDir;   // +1 behind the ball (air rises), -1 in front (air is pulled down)
out vec4 fragColor;
uniform sampler2D uNoise2D;          // 256^2 random lattice, linear + repeat
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise2D, (i + f + 0.5) * (1.0 / 256.0)).r;
}
float fbm2(vec2 p, int oct) {
  float a = 0.5, s = 0.0, norm = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= oct) break;
    s += a * n2(p);
    norm += a;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    a *= 0.5;
  }
  return s / norm;
}
/* the smoke pattern itself: curling filaments and a soft veil, in a frozen twist round the ball */
float smokeField(vec2 p, vec2 o) {
  float r = length(p);
  float ang = 1.1 / (0.45 + r * r * 0.45) + uSeed;
  float c = cos(ang), s = sin(ang);
  vec2 q = mat2(c, -s, s, c) * p * vec2(0.62, 1.0) + o;
  vec2 w = vec2(fbm2(q * 1.05 + vec2(uSeed, uTurb * 0.035), 3), fbm2(q * 1.05 + vec2(5.2 - uTurb * 0.03, uSeed * 1.7), 3));
  float n = fbm2(q * 1.6 + w * (2.8 + uGust * 1.8) + vec2(-uTurb * 0.07, uTurb * 0.025), 4);
  float ridge = 1.0 - abs(2.0 * n - 1.0);
  float fil = pow(ridge, 12.0);                      // thin curling filaments
  float body = smoothstep(0.56, 0.86, n) * 0.18;     // soft veil around them
  float lanes = smoothstep(0.42, 0.66, fbm2(q * 0.5 + vec2(uSeed * 3.1, -uTurb * 0.02), 2));
  return (fil + body) * lanes;
}
/* where the smoke now at p was before c units of draught: dragged round the ball and
   along the wheel's surface (down in front, up behind), strongest close to the glass */
vec2 upstream(vec2 p, float c) {
  float near = exp(-max(length(p) - 0.95, 0.0) * 1.4);
  float a = -c * 0.45 * near * uFlowDir;
  float cs = cos(a), sn = sin(a);
  return mat2(cs, -sn, sn, cs) * p - vec2(0.0, uFlowDir * c * 0.8 * near);
}
void main() {
  vec2 p = vP * uInvR;             // in ball radii, origin at the ball's centre
  // where the smoke lives: hugging the glass and trailing off to the sides;
  // the draught billows it outwards a little
  vec2 pz = p * (1.0 - 0.1 * uGust);
  float r = length(pz);
  float ring = exp(-pow((r - 1.12) / 0.42, 2.0));
  float drift = (1.0 - smoothstep(0.9, 1.75, length(pz * vec2(0.5, 1.05)))) * 0.42;
  float zone = max(ring, drift);
  if (uFront > 0.5) zone *= smoothstep(0.97, 1.14, length(p));   // in front: only outside the glass
  zone *= (1.0 - smoothstep(0.7, 1.0, abs(vQuad.x))) * (1.0 - smoothstep(0.7, 1.0, abs(vQuad.y)));
  if (zone < 0.003) discard;
  // two staggered phases of the same flow, cross-faded, so the draught can run on
  // indefinitely without winding the smoke into stripes
  const float P = 1.1;
  float ca = fract(uSpin / P);
  float cb = fract(uSpin / P + 0.5);
  float wa = 1.0 - abs(2.0 * ca - 1.0);
  float wb = 1.0 - wa;
  // contrast-preserving blend: a plain mix would halve the filaments mid-way
  // between the phases, so the smoke would slowly dim and brighten at rest
  float d = (smokeField(upstream(p, ca * P), vec2(0.0)) * wa
           + smokeField(upstream(p, cb * P), vec2(0.0)) * wb) / sqrt(wa * wa + wb * wb);
  d *= zone * 1.25;
  vec3 col = mix(uColA, uColB, smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(p.x * 1.3 + p.y * 0.7 + uSeed + uTurb * 0.05)));
  col = mix(col, uColC, clamp(d * 0.9, 0.0, 1.0));
  fragColor = vec4(col * d * uIntensity, 1.0);
}`;

  const POINTS_VS = HEADER + `
layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec2 aUv;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform float uTime;
uniform float uPhase;
uniform float uSpin;
uniform float uInvR;
uniform float uPxPerUnit;
uniform vec3 uColorA;
uniform vec3 uColorB;
out vec3 vColor;
out float vAlpha;
void main() {
  float s = aUv.x;
  float a = uPhase * (0.45 + 0.9 * s);
  float c = cos(a), sn = sin(a);
  vec3 p = aPosition;
  p = vec3(c * p.x + sn * p.z, p.y + 0.025 * sin(uTime * 0.7 + s * 40.0), -sn * p.x + c * p.z);
  // carried round the axle by the wheel's draught, slower the further out
  float d = length(p.yz) * uInvR;
  float b = uSpin * (0.35 + 0.65 * s) * 1.1 / (0.45 + d * d);
  float cb = cos(b), sb = sin(b);
  p = vec3(p.x, cb * p.y - sb * p.z, sb * p.y + cb * p.z);
  vec4 mv = uView * uModel * vec4(p, 1.0);
  gl_Position = uProj * mv;
  gl_PointSize = clamp(aUv.y * uPxPerUnit / max(0.1, -mv.z), 1.0, 48.0);
  float tw = 0.5 + 0.5 * sin(uTime * (1.1 + 2.6 * s) + s * 91.0);
  vAlpha = 0.2 + 0.8 * tw * tw;
  vColor = mix(uColorA, uColorB, step(0.58, fract(s * 13.7)));
}`;

  const POINTS_FS = HEADER + `
in vec3 vColor;
in float vAlpha;
uniform float uIntensity;
out vec4 fragColor;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 4.0) * (1.0 - r2);
  fragColor = vec4(vColor * (a * vAlpha * uIntensity), 1.0);
}`;

  /* ------------------------------------------------------------------ */
  /* Renderer                                                            */
  /* ------------------------------------------------------------------ */
  function createRenderer(canvas) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      gl = null;
    }
    if (!gl) return null;

    const hdr = !!gl.getExtension('EXT_color_buffer_float');
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    const maxAnisotropy = aniso ? gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    const COLOR_INTERNAL = hdr ? gl.RGBA16F : gl.RGBA8;
    const COLOR_TYPE = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    let msaaSamples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error('Shader compile error: ' + gl.getShaderInfoLog(s));
      }
      return s;
    }

    function program(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
      }
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
      }
      return { p, u };
    }

    const progPBR = program(PBR_VS, PBR_FS);
    const progBasic = program(BASIC_VS, BASIC_FS);
    const progSprite = program(SPRITE_VS, BASIC_FS);
    const progDepth = program(DEPTH_VS, DEPTH_FS);
    const progPrefilter = program(QUAD_VS, PREFILTER_FS);
    const progHigh = program(QUAD_VS, HIGHPASS_FS);
    const progBlur = program(QUAD_VS, BLUR_FS);
    const progFinal = program(QUAD_VS, FINAL_FS);
    const progGlass = program(GLASS_VS, GLASS_FS);
    const progPoints = program(POINTS_VS, POINTS_FS);
    const progSmoke = program(SMOKE_VS, SMOKE_FS);

    /* ---------- random lattices for the smoke and mist noise ---------- */
    const noiseRand = (() => {
      let seed = 1234567;
      return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    })();
    const noiseTex = (target, size, dims) => {
      const t = gl.createTexture();
      gl.bindTexture(target, t);
      const data = new Uint8Array(Math.pow(size, dims));
      for (let i = 0; i < data.length; i++) data[i] = Math.floor(noiseRand() * 256);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (dims === 3) gl.texImage3D(target, 0, gl.R8, size, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, data);
      else gl.texImage2D(target, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.REPEAT);
      if (dims === 3) gl.texParameteri(target, gl.TEXTURE_WRAP_R, gl.REPEAT);
      return t;
    };
    const noise3D = noiseTex(gl.TEXTURE_3D, 64, 3);
    const noise2D = noiseTex(gl.TEXTURE_2D, 256, 2);
    const emptyVAO = gl.createVertexArray();

    const U = (prog, name) => (prog.u[name] === undefined ? null : prog.u[name]);

    /* ---------- geometry upload ---------- */
    function gpu(geometry) {
      if (geometry.gpu) return geometry.gpu;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const attrib = (loc, data, size) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      attrib(0, geometry.positions, 3);
      attrib(1, geometry.normals, 3);
      attrib(2, geometry.uvs, 2);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      geometry.gpu = {
        vao,
        count: geometry.indices.length,
        type: geometry.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT
      };
      return geometry.gpu;
    }

    function gpuPoints(geometry) {
      if (geometry.gpu) return geometry.gpu;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const attrib = (loc, data, size) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      attrib(0, geometry.positions, 3);
      attrib(2, geometry.uvs, 2);
      gl.bindVertexArray(null);
      geometry.gpu = { vao, count: geometry.count };
      return geometry.gpu;
    }

    function drawGeometry(geometry) {
      const g = gpu(geometry);
      gl.bindVertexArray(g.vao);
      gl.drawElements(gl.TRIANGLES, g.count, g.type, 0);
    }

    function drawQuad() {
      gl.bindVertexArray(emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* ---------- textures ---------- */
    function uploadTexture(t, source) {
      const o = t.opts;
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, o.flipY !== false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, o.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso && o.anisotropy > 1) {
        gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.anisotropy, maxAnisotropy));
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }

    function createTexture(source, opts) {
      const t = { tex: gl.createTexture(), opts: opts || {} };
      uploadTexture(t, source);
      return t;
    }

    function colorTarget(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_INTERNAL, w, h, 0, gl.RGBA, COLOR_TYPE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo, w, h };
    }

    function freeTarget(t) {
      if (!t) return;
      if (t.tex) gl.deleteTexture(t.tex);
      if (t.fbo) gl.deleteFramebuffer(t.fbo);
      if (t.depth) gl.deleteRenderbuffer(t.depth);
      if (t.color) gl.deleteRenderbuffer(t.color);
    }

    /* ---------- environment (PMREM equivalent) ---------- */
    const ENV_W = 256, ENV_H = 128, ENV_LEVELS = 9;
    const ENV_SAMPLES = [96, 192, 256, 384, 512, 768, 1024, 1024, 1024];
    let envTex = null;

    function buildEnvironment(env) {
      envTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, envTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_INTERNAL, ENV_W, ENV_H * ENV_LEVELS, 0, gl.RGBA, COLOR_TYPE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, envTex, 0);

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(progPrefilter.p);
      const u = progPrefilter.u;
      const flat = (key) => new Float32Array(env.panels.flatMap((p) => p[key]));
      gl.uniform3fv(U(progPrefilter, 'uBg'), env.background);
      gl.uniform3fv(U(progPrefilter, 'uPC'), flat('center'));
      gl.uniform3fv(U(progPrefilter, 'uPN'), flat('normal'));
      gl.uniform3fv(U(progPrefilter, 'uPU'), flat('u'));
      gl.uniform3fv(U(progPrefilter, 'uPV'), flat('v'));
      gl.uniform2fv(U(progPrefilter, 'uPH'), flat('half'));
      gl.uniform3fv(U(progPrefilter, 'uPCol'), flat('color'));
      gl.uniform2f(u.uSize, ENV_W, ENV_H);
      gl.uniform1f(U(progPrefilter, 'uEncode'), hdr ? 0 : 1);
      for (let level = 0; level < ENV_LEVELS; level++) {
        gl.viewport(0, level * ENV_H, ENV_W, ENV_H);
        gl.uniform1f(u.uLevel, level);
        gl.uniform1f(u.uRoughness, Math.max(0.1, level / (ENV_LEVELS - 1)));
        gl.uniform1i(u.uSamples, ENV_SAMPLES[level]);
        drawQuad();
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
    }

    /* ---------- shadow map ---------- */
    const SHADOW_SIZE = 2048;
    const shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const shadowFBO = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);

    /* ---------- screen-sized targets ---------- */
    let W = 0, H = 0;
    let sceneMS = null, sceneTarget = null, bright = null, mips = [];
    let grabTarget = null; // copy of the frame behind the glass, for refraction

    function allocMSAA(w, h) {
      if (msaaSamples <= 0) return null;
      const color = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, color);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaaSamples, COLOR_INTERNAL, w, h);
      const depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaaSamples, gl.DEPTH_COMPONENT24, w, h);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        freeTarget({ fbo, color, depth });
        msaaSamples = 0;
        return null;
      }
      return { fbo, color, depth };
    }

    function setSize(w, h) {
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      if (w === W && h === H && sceneTarget) return;
      W = w;
      H = h;
      canvas.width = w;
      canvas.height = h;
      freeTarget(sceneMS);
      freeTarget(sceneTarget);
      freeTarget(bright);
      freeTarget(grabTarget);
      grabTarget = null;
      mips.forEach((m) => { freeTarget(m.hT); freeTarget(m.vT); });

      sceneMS = allocMSAA(w, h);
      sceneTarget = colorTarget(w, h);
      if (!sceneMS) {
        const depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneTarget.fbo);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        sceneTarget.depth = depth;
      }
      let bw = Math.max(1, Math.round(w / 2)), bh = Math.max(1, Math.round(h / 2));
      bright = colorTarget(bw, bh);
      mips = [];
      for (let i = 0; i < 5; i++) {
        mips.push({ w: bw, ht: bh, hT: colorTarget(bw, bh), vT: colorTarget(bw, bh) });
        bw = Math.max(1, Math.round(bw / 2));
        bh = Math.max(1, Math.round(bh / 2));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* UnrealBloomPass: kernel sizes 3,5,7,9,11 with sigma = radius */
    const KERNELS = [3, 5, 7, 9, 11];
    const COEFS = KERNELS.map((r) => {
      const a = new Float32Array(11);
      for (let i = 0; i < r; i++) a[i] = (0.39894 * Math.exp((-0.5 * i * i) / (r * r))) / r;
      return a;
    });

    /* ---------- draw helpers ---------- */
    function setSide(side) {
      if (side === 'double') {
        gl.disable(gl.CULL_FACE);
      } else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(side === 'back' ? gl.FRONT : gl.BACK);
      }
    }

    function setBlend(mode) {
      if (mode === 'additive') {
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
    }

    function setFrameUniforms(prog, f) {
      gl.uniformMatrix4fv(U(prog, 'uView'), false, f.camera.view);
      gl.uniformMatrix4fv(U(prog, 'uProj'), false, f.camera.proj);
      gl.uniform3fv(U(prog, 'uFogColor'), f.fog.color);
    }

    function drawBasic(prog, mesh, f) {
      const m = mesh.material;
      gl.uniform3fv(U(prog, 'uColor'), m.color);
      gl.uniform1f(U(prog, 'uOpacity'), m.opacity === undefined ? 1 : m.opacity);
      gl.uniform1f(U(prog, 'uFogDensity'), m.fog === false ? 0 : f.fog.density);
      if (m.map) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, m.map.tex);
        gl.uniform1i(U(prog, 'uMap'), 2);
        gl.uniform1f(U(prog, 'uUseMap'), 1);
      } else {
        gl.uniform1f(U(prog, 'uUseMap'), 0);
      }
      if (prog === progSprite) {
        gl.uniform3fv(U(prog, 'uCenter'), mesh.worldPosition());
        gl.uniform2f(U(prog, 'uScale'), mesh.scale[0], mesh.scale[1]);
      } else {
        gl.uniformMatrix4fv(U(prog, 'uModel'), false, mesh.world);
        const r = m.uvRepeat || [1, 1];
        gl.uniform2f(U(prog, 'uUvRepeat'), r[0], r[1]);
      }
      setSide(m.side || 'front');
      drawGeometry(mesh.geometry);
    }

    const _mv = new Float32Array(16);
    const _toLocal = new Float32Array(9);

    function setGlassUniforms(G, f, mesh) {
      const m = mesh.material;
      const w = mesh.world;
      const c = [w[12], w[13], w[14]];
      // world -> local rotation = transpose of the (unit-scale) upper 3x3
      const sx = Math.hypot(w[0], w[1], w[2]) || 1, sy = Math.hypot(w[4], w[5], w[6]) || 1, sz = Math.hypot(w[8], w[9], w[10]) || 1;
      _toLocal[0] = w[0] / sx; _toLocal[1] = w[4] / sy; _toLocal[2] = w[8] / sz;
      _toLocal[3] = w[1] / sx; _toLocal[4] = w[5] / sy; _toLocal[5] = w[9] / sz;
      _toLocal[6] = w[2] / sx; _toLocal[7] = w[6] / sy; _toLocal[8] = w[10] / sz;
      const radius = m.radius * sx;
      m4.multiply(_mv, f.camera.view, w);
      const depth = Math.max(0.1, -_mv[14]);
      gl.uniformMatrix4fv(U(G, 'uModel'), false, w);
      m4.normalMatrix(mesh.normalMat, w);
      gl.uniformMatrix3fv(U(G, 'uNormalMat'), false, mesh.normalMat);
      gl.uniform3fv(U(G, 'uCenter'), c);
      gl.uniform1f(U(G, 'uRadius'), radius);
      gl.uniformMatrix3fv(U(G, 'uToLocal'), false, _toLocal);
      gl.uniform3fv(U(G, 'uCoreHalf'), m.coreHalf || [0.7, 0.42, 0.42]);
      gl.uniform1f(U(G, 'uLens'), (0.5 * f.camera.proj[5] * radius) / depth);
      gl.uniform1f(U(G, 'uRefraction'), m.refraction === undefined ? 0.35 : m.refraction);
      gl.uniform1f(U(G, 'uReflect'), m.reflect === undefined ? 1 : m.reflect);
      gl.uniform1f(U(G, 'uGlow'), m.glow === undefined ? 1 : m.glow);
      gl.uniform1f(U(G, 'uMist'), m.mist === undefined ? 1 : m.mist);
      gl.uniform3fv(U(G, 'uGlowBlue'), m.glowBlue);
      gl.uniform3fv(U(G, 'uGlowGold'), m.glowGold);
      gl.uniform1f(U(G, 'uFlash'), m.flash || 0);
      gl.uniform3fv(U(G, 'uSmokeViolet'), m.smokeViolet || m.glowBlue);
      gl.uniform3fv(U(G, 'uTint'), m.tint || [1, 1, 1]);
    }

    /* Glass: inner wall first (additive), then a copy of the frame, then the outer wall refracting that copy */
    function drawGlass(f) {
      const G = progGlass;
      gl.useProgram(G.p);
      gl.uniformMatrix4fv(U(G, 'uView'), false, f.camera.view);
      gl.uniformMatrix4fv(U(G, 'uProj'), false, f.camera.proj);
      gl.uniform3fv(U(G, 'uCameraPos'), f.camera.position);
      gl.uniform3fv(U(G, 'uDirColor'), f.lights.dirColor);
      gl.uniform3fv(U(G, 'uDirDir'), f.lights.dirDir);
      gl.uniform3fv(U(G, 'uPointPos'), f.lights.pointPos);
      gl.uniform3fv(U(G, 'uPointColor'), f.lights.pointColor);
      gl.uniform1fv(U(G, 'uPointDistance'), f.lights.pointDistance);
      gl.uniform1fv(U(G, 'uPointDecay'), f.lights.pointDecay);
      gl.uniform3fv(U(G, 'uFogColor'), f.fog.color);
      gl.uniform1f(U(G, 'uFogDensity'), f.fog.density);
      gl.uniform1f(U(G, 'uEnvIntensity'), f.envIntensity);
      gl.uniform1f(U(G, 'uEnvLevels'), ENV_LEVELS);
      gl.uniform2f(U(G, 'uEnvSize'), ENV_W, ENV_H);
      gl.uniform1f(U(G, 'uEnvEncoded'), hdr ? 0 : 1);
      gl.uniform2f(U(G, 'uInvRes'), 1 / W, 1 / H);
      gl.uniform1f(U(G, 'uTime'), f.time || 0);
      gl.uniform1f(U(G, 'uPhase'), f.phase || 0);
      gl.uniform1f(U(G, 'uTurb'), f.turb || 0);
      gl.uniform1f(U(G, 'uSpin'), f.spin || 0);
      gl.uniform1f(U(G, 'uGust'), f.gust || 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, envTex);
      gl.uniform1i(U(G, 'uEnvMap'), 0);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_3D, noise3D);
      gl.uniform1i(U(G, 'uNoise3D'), 4);

      // inner (far) wall
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniform1f(U(G, 'uBackFace'), 1);
      for (const mesh of f.glass) {
        if (!mesh.visible) continue;
        setGlassUniforms(G, f, mesh);
        drawGeometry(mesh.geometry);
      }

      // copy everything drawn so far
      if (!grabTarget) grabTarget = colorTarget(W, H);
      const sceneFBO = sceneMS ? sceneMS.fbo : sceneTarget.fbo;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sceneFBO);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, grabTarget.fbo);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO);
      gl.viewport(0, 0, W, H);

      // outer (near) wall
      gl.disable(gl.BLEND);
      gl.cullFace(gl.BACK);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, grabTarget.tex);
      gl.uniform1i(U(G, 'uGrab'), 3);
      gl.uniform1f(U(G, 'uBackFace'), 0);
      for (const mesh of f.glass) {
        if (!mesh.visible) continue;
        setGlassUniforms(G, f, mesh);
        drawGeometry(mesh.geometry);
      }
      gl.activeTexture(gl.TEXTURE0);
    }

    function drawSmoke(mesh, f) {
      const S = progSmoke;
      const m = mesh.material;
      gl.useProgram(S.p);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniformMatrix4fv(U(S, 'uView'), false, f.camera.view);
      gl.uniformMatrix4fv(U(S, 'uProj'), false, f.camera.proj);
      gl.uniform3fv(U(S, 'uCenter'), mesh.worldPosition());
      gl.uniform1f(U(S, 'uTurb'), f.turb || 0);
      gl.uniform1f(U(S, 'uSpin'), f.spin || 0);
      gl.uniform1f(U(S, 'uGust'), f.gust || 0);
      gl.uniform1f(U(S, 'uFlowDir'), m.flowDir || 1);
      gl.uniform2f(U(S, 'uScale'), mesh.scale[0], mesh.scale[1]);
      gl.uniform1f(U(S, 'uDepthOffset'), m.depthOffset || 0);
      gl.uniform1f(U(S, 'uInvR'), 1 / m.unit);
      gl.uniform1f(U(S, 'uTime'), f.time || 0);
      gl.uniform1f(U(S, 'uPhase'), f.phase || 0);
      gl.uniform1f(U(S, 'uIntensity'), m.intensity === undefined ? 1 : m.intensity);
      gl.uniform1f(U(S, 'uSeed'), m.seed || 0);
      gl.uniform1f(U(S, 'uFront'), m.front ? 1 : 0);
      gl.uniform3fv(U(S, 'uColA'), m.colorA);
      gl.uniform3fv(U(S, 'uColB'), m.colorB);
      gl.uniform3fv(U(S, 'uColC'), m.colorC);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, noise2D);
      gl.uniform1i(U(S, 'uNoise2D'), 4);
      gl.activeTexture(gl.TEXTURE0);
      setSide('double');
      drawGeometry(mesh.geometry);
    }

    function drawTransparent(mesh, f) {
      if (!mesh.visible) return;
      const type = mesh.material.type;
      if (type === 'smoke') {
        drawSmoke(mesh, f);
        return;
      }
      const prog = type === 'sprite' ? progSprite : progBasic;
      gl.useProgram(prog.p);
      setFrameUniforms(prog, f);
      setBlend(mesh.material.blending);
      drawBasic(prog, mesh, f);
    }

    /* Additive glitter particles */
    function drawPointClouds(f) {
      const Pp = progPoints;
      gl.useProgram(Pp.p);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniformMatrix4fv(U(Pp, 'uView'), false, f.camera.view);
      gl.uniformMatrix4fv(U(Pp, 'uProj'), false, f.camera.proj);
      gl.uniform1f(U(Pp, 'uTime'), f.time || 0);
      gl.uniform1f(U(Pp, 'uPhase'), f.phase || 0);
      gl.uniform1f(U(Pp, 'uSpin'), f.spin || 0);
      gl.uniform1f(U(Pp, 'uPxPerUnit'), 0.5 * H * f.camera.proj[5]);
      for (const mesh of f.points) {
        if (!mesh.visible) continue;
        const m = mesh.material;
        gl.uniformMatrix4fv(U(Pp, 'uModel'), false, mesh.world);
        gl.uniform1f(U(Pp, 'uInvR'), 1 / (m.unit || 1));
        gl.uniform3fv(U(Pp, 'uColorA'), m.colorA);
        gl.uniform3fv(U(Pp, 'uColorB'), m.colorB);
        gl.uniform1f(U(Pp, 'uIntensity'), m.intensity === undefined ? 1 : m.intensity);
        const g = gpuPoints(mesh.geometry);
        gl.bindVertexArray(g.vao);
        gl.drawArrays(gl.POINTS, 0, g.count);
      }
    }

    function render(f) {
      /* 1. Shadow map (back faces, like three.js' default shadowSide) */
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.useProgram(progDepth.p);
      gl.uniformMatrix4fv(U(progDepth, 'uLightVP'), false, f.shadow.viewProj);
      for (const mesh of f.shadow.casters) {
        if (!mesh.visible) continue;
        gl.uniformMatrix4fv(U(progDepth, 'uModel'), false, mesh.world);
        drawGeometry(mesh.geometry);
      }

      /* 2. Main HDR pass */
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneMS ? sceneMS.fbo : sceneTarget.fbo);
      gl.viewport(0, 0, W, H);
      gl.clearColor(f.clearColor[0], f.clearColor[1], f.clearColor[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // background layer, drawn first, in order: whatever comes after it always
      // covers it, wherever it is in depth (the backdrop, its lights and the slogan)
      if (f.background && f.background.length) {
        for (const mesh of f.background) {
          if (!mesh.visible) continue;
          const m = mesh.material;
          const prog = m.type === 'sprite' ? progSprite : progBasic;
          gl.useProgram(prog.p);
          setFrameUniforms(prog, f);
          if (m.transparent || m.type === 'sprite' || m.blending) {
            gl.enable(gl.BLEND);
            setBlend(m.blending);
          } else {
            gl.disable(gl.BLEND);
          }
          gl.depthMask(false);
          drawBasic(prog, mesh, f);
        }
        gl.disable(gl.BLEND);
        gl.depthMask(true);
      }

      // physically based meshes
      const P = progPBR;
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(U(P, 'uView'), false, f.camera.view);
      gl.uniformMatrix4fv(U(P, 'uProj'), false, f.camera.proj);
      gl.uniform3fv(U(P, 'uCameraPos'), f.camera.position);
      gl.uniformMatrix4fv(U(P, 'uShadowMat'), false, f.shadow.matrix);
      gl.uniform3fv(U(P, 'uHemiSky'), f.lights.hemiSky);
      gl.uniform3fv(U(P, 'uHemiGround'), f.lights.hemiGround);
      gl.uniform3fv(U(P, 'uDirColor'), f.lights.dirColor);
      gl.uniform3fv(U(P, 'uDirDir'), f.lights.dirDir);
      gl.uniform3fv(U(P, 'uPointPos'), f.lights.pointPos);
      gl.uniform3fv(U(P, 'uPointColor'), f.lights.pointColor);
      gl.uniform1fv(U(P, 'uPointDistance'), f.lights.pointDistance);
      gl.uniform1fv(U(P, 'uPointDecay'), f.lights.pointDecay);
      gl.uniform3fv(U(P, 'uFogColor'), f.fog.color);
      gl.uniform1f(U(P, 'uFogDensity'), f.fog.density);
      gl.uniform1f(U(P, 'uEnvIntensity'), f.envIntensity);
      gl.uniform1f(U(P, 'uEnvLevels'), ENV_LEVELS);
      gl.uniform2f(U(P, 'uEnvSize'), ENV_W, ENV_H);
      gl.uniform1f(U(P, 'uEnvEncoded'), hdr ? 0 : 1);
      gl.uniform1f(U(P, 'uShadowTexel'), 1 / SHADOW_SIZE);
      gl.uniform1f(U(P, 'uShadowBias'), f.shadow.bias);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, envTex);
      gl.uniform1i(U(P, 'uEnvMap'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.uniform1i(U(P, 'uShadowMap'), 1);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      for (const mesh of f.opaque) {
        const m = mesh.material;
        if (!mesh.visible || m.type !== 'pbr') continue;
        gl.uniformMatrix4fv(U(P, 'uModel'), false, mesh.world);
        m4.normalMatrix(mesh.normalMat, mesh.world);
        gl.uniformMatrix3fv(U(P, 'uNormalMat'), false, mesh.normalMat);
        gl.uniform3fv(U(P, 'uColor'), m.color);
        gl.uniform1f(U(P, 'uMetalness'), m.metalness);
        gl.uniform1f(U(P, 'uRoughness'), m.roughness);
        gl.uniform1f(U(P, 'uClearcoat'), m.clearcoat || 0);
        gl.uniform1f(U(P, 'uClearcoatRoughness'), m.clearcoatRoughness || 0);
        const ei = m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity;
        const e = m.emissive || [0, 0, 0];
        gl.uniform3f(U(P, 'uEmissive'), e[0] * ei, e[1] * ei, e[2] * ei);
        gl.uniform1f(U(P, 'uReceiveShadow'), mesh.receiveShadow ? 1 : 0);
        drawGeometry(mesh.geometry);
      }

      // unlit opaque meshes
      gl.useProgram(progBasic.p);
      setFrameUniforms(progBasic, f);
      for (const mesh of f.opaque) {
        if (!mesh.visible || mesh.material.type !== 'basic') continue;
        drawBasic(progBasic, mesh, f);
      }

      // transparent meshes, back to front
      gl.useProgram(progSprite.p);
      setFrameUniforms(progSprite, f);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      for (const mesh of f.transparent) drawTransparent(mesh, f);
      if (f.glass && f.glass.length) drawGlass(f);
      if (f.points && f.points.length) drawPointClouds(f);
      if (f.overlay) {
        gl.enable(gl.BLEND);
        for (const mesh of f.overlay) drawTransparent(mesh, f);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      /* 3. MSAA resolve */
      if (sceneMS) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sceneMS.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneTarget.fbo);
        gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      }

      /* 4. UnrealBloomPass */
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bright.fbo);
      gl.viewport(0, 0, bright.w, bright.h);
      gl.useProgram(progHigh.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTarget.tex);
      gl.uniform1i(U(progHigh, 'uTex'), 0);
      gl.uniform1f(U(progHigh, 'uThreshold'), f.bloom.threshold);
      gl.uniform1f(U(progHigh, 'uSmoothWidth'), 0.01);
      drawQuad();

      gl.useProgram(progBlur.p);
      gl.uniform1i(U(progBlur, 'uTex'), 0);
      let input = bright;
      for (let i = 0; i < mips.length; i++) {
        const mip = mips[i];
        gl.uniform1i(U(progBlur, 'uRadius'), KERNELS[i]);
        gl.uniform1fv(U(progBlur, 'uCoef'), COEFS[i]);
        gl.uniform2f(U(progBlur, 'uInvSize'), 1 / mip.w, 1 / mip.ht);
        gl.viewport(0, 0, mip.w, mip.ht);
        gl.bindFramebuffer(gl.FRAMEBUFFER, mip.hT.fbo);
        gl.bindTexture(gl.TEXTURE_2D, input.tex);
        gl.uniform2f(U(progBlur, 'uDir'), 1, 0);
        drawQuad();
        gl.bindFramebuffer(gl.FRAMEBUFFER, mip.vT.fbo);
        gl.bindTexture(gl.TEXTURE_2D, mip.hT.tex);
        gl.uniform2f(U(progBlur, 'uDir'), 0, 1);
        drawQuad();
        input = mip.vT;
      }

      /* 5. Output: bloom composite + ACES Filmic + sRGB */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(progFinal.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTarget.tex);
      gl.uniform1i(U(progFinal, 'uScene'), 0);
      for (let i = 0; i < 5; i++) {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, mips[i].vT.tex);
        gl.uniform1i(U(progFinal, 'uB' + i), 1 + i);
      }
      gl.uniform1f(U(progFinal, 'uBloom'), f.bloom.strength * f.bloom.factor);
      gl.uniform1f(U(progFinal, 'uExposure'), f.exposure);
      drawQuad();
      gl.activeTexture(gl.TEXTURE0);
    }

    return {
      gl,
      hdr,
      maxAnisotropy,
      get msaaSamples() { return msaaSamples; },
      createTexture,
      updateTexture: uploadTexture,
      buildEnvironment,
      setSize,
      render
    };
  }

  QA.linearFromHex = linearFromHex;
  QA.v3 = v3;
  QA.m4 = m4;
  QA.Node = Node;
  QA.Mesh = Mesh;
  QA.geo = { box, roundedBox, cylinder, sphere, plane, tube, rotateZ, points };
  QA.raycast = raycast;
  QA.OrbitControls = OrbitControls;
  QA.createRenderer = createRenderer;
})(window);
