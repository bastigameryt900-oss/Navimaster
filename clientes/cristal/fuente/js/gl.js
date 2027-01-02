// Un motor chico sobre WebGL 2: programas, mallas, texturas y lienzos. Solo lo que usa el patio.

export const mezcla = (a, b, t) => a + (b - a) * t;
export const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = entre((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const G = Math.PI / 180;

// El patio se desvanece donde empieza un texto: bordes izquierdo, derecho y de arriba (en puntos de la pantalla) y qué tan suave.
const VELO = `uniform vec4 uVelo;vec4 velar(vec4 c){vec3 p=vec3(gl_FragCoord.x-uVelo.x,uVelo.y-gl_FragCoord.x,uVelo.z-gl_FragCoord.y),q=clamp(p/uVelo.w*.5+.5,0.,1.);q*=q*(3.-2.*q);return c*q.x*q.y*q.z;}\n`;

// ---------- matrices (por columnas) ----------
export const M = {
  nada: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  por(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) o[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
    return o;
  },
  /** Perspectiva con el centro corrido: `dx` y `dy` mueven la escena en la pantalla (de -1 a 1). */
  lente(alto, aspecto, cerca, lejos, dx = 0, dy = 0) {
    const f = 1 / Math.tan(alto / 2), o = new Float32Array(16);
    o[0] = f / aspecto; o[5] = f; o[8] = -dx; o[9] = -dy;
    o[10] = (lejos + cerca) / (cerca - lejos); o[11] = -1; o[14] = (2 * lejos * cerca) / (cerca - lejos);
    return o;
  },
  mirar(ojo, a, arriba) {
    const z = V.unidad(V.resta(ojo, a)), x = V.unidad(V.cruz(arriba, z)), y = V.cruz(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.punto(x, ojo), -V.punto(y, ojo), -V.punto(z, ojo), 1]);
  },
  /** Lugar, giro (x, y, z en radianes, aplicados en ese orden) y tamaño. */
  puesto([x, y, z], giro, k = 1) {
    const [a, b, c] = giro || [0, 0, 0];
    const [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
    return new Float32Array([cc * cb * k, sc * cb * k, -sb * k, 0, (cc * sb * sa - sc * ca) * k, (sc * sb * sa + cc * ca) * k, cb * sa * k, 0, (cc * sb * ca + sc * sa) * k, (sc * sb * ca - cc * sa) * k, cb * ca * k, 0, x, y, z, 1]);
  },
  /** Alrededor de un punto fijo. */
  desde(pie, lugar, giro, k) {
    const m = M.puesto([0, 0, 0], giro, k), q = M.punto(m, pie);
    for (let i = 0; i < 3; i++) m[12 + i] = pie[i] + (lugar?.[i] || 0) - q[i];
    return m;
  },
  punto: (m, [x, y, z], w = 1) => [0, 1, 2, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i] * w),
  inversa(m) {
    const o = new Float32Array(16), a = Array.from({ length: 4 }, (_, f) => [...Array.from({ length: 4 }, (_, c) => m[c * 4 + f]), ...Array.from({ length: 4 }, (_, c) => +(c === f))]);
    for (let i = 0; i < 4; i++) {
      let p = i;
      for (let f = i + 1; f < 4; f++) if (Math.abs(a[f][i]) > Math.abs(a[p][i])) p = f;
      [a[i], a[p]] = [a[p], a[i]];
      const d = a[i][i] || 1e-12;
      a[i] = a[i].map((x) => x / d);
      for (let f = 0; f < 4; f++) if (f !== i) { const k = a[f][i]; if (k) a[f] = a[f].map((x, c) => x - k * a[i][c]); }
    }
    for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) o[c * 4 + f] = a[f][4 + c];
    return o;
  },
};
export const V = {
  resta: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  suma: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  largo: (a) => Math.hypot(a[0], a[1], a[2]),
  unidad: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};

// ---------- el motor ----------
export function motor(gl) {
  const PONE = {
    [gl.FLOAT]: (u, v) => (v.length ? gl.uniform1fv(u, v) : gl.uniform1f(u, v)), [gl.INT]: (u, v) => gl.uniform1i(u, v), [gl.BOOL]: (u, v) => gl.uniform1i(u, v ? 1 : 0),
    [gl.FLOAT_VEC2]: (u, v) => gl.uniform2fv(u, v), [gl.FLOAT_VEC3]: (u, v) => gl.uniform3fv(u, v), [gl.FLOAT_VEC4]: (u, v) => gl.uniform4fv(u, v), [gl.FLOAT_MAT4]: (u, v) => gl.uniformMatrix4fv(u, false, v),
  };
  let activo = null;
  const estado = {};

  function programa(vs, fs, define = "") {
    const cabeza = `#version 300 es\n${define}precision highp float;precision highp int;\n`, p = gl.createProgram(), partes = [];
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, VELO + fs]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, cabeza + texto);
      gl.compileShader(s);
      gl.attachShader(p, s);
      partes.push(s);
    }
    gl.linkProgram(p);
    return { p, partes, listo: false, u: {} };
  }
  /** Termina de enlazar; se hace aparte para que el navegador compile todo a la vez. */
  function enlazar(g) {
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error("GLSL: " + (g.partes.map((s) => gl.getShaderInfoLog(s)).filter(Boolean).join("\n") || gl.getProgramInfoLog(g.p)));
    g.partes.forEach((s) => gl.deleteShader(s));
    for (let i = 0, n = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(g.p, i), nombre = a.name.replace("[0]", ""), lugar = gl.getUniformLocation(g.p, a.name);
      if (a.type === gl.SAMPLER_2D) g.u[nombre] = { tex: true, lugar };
      else g.u[nombre] = { pon: PONE[a.type], lugar };
    }
    let unidad = 0;
    gl.useProgram(g.p);
    activo = g;
    for (const u of Object.values(g.u)) if (u.tex) { u.unidad = unidad; gl.uniform1i(u.lugar, unidad++); }
    g.listo = true;
    return g;
  }
  function usar(g, ...valores) {
    if (!g.listo) enlazar(g);
    if (activo !== g) { gl.useProgram(g.p); activo = g; g.fresco = true; }
    for (const v of valores) for (const k in v) {
      const u = g.u[k];
      if (!u || v[k] == null) continue;
      if (u.tex) { gl.activeTexture(gl.TEXTURE0 + u.unidad); gl.bindTexture(gl.TEXTURE_2D, v[k].t || v[k]); }
      else u.pon(u.lugar, v[k]);
    }
    return g;
  }

  /** partes: [[datos, [[lugar, cuantos, tipo, normal, paso, desde, porInstancia], …]], …] */
  function malla(partes, indices, modo = gl.TRIANGLES) {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    const bufs = partes.map(([datos, campos]) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
      for (const [lugar, n, tipo = gl.FLOAT, normal = false, paso = 0, desde = 0, inst = 0] of campos) {
        gl.enableVertexAttribArray(lugar);
        gl.vertexAttribPointer(lugar, n, tipo, normal, paso, desde);
        if (inst) gl.vertexAttribDivisor(lugar, 1);
      }
      return b;
    });
    const m = { v, modo, bufs, n: 0, tipo: gl.UNSIGNED_SHORT };
    if (indices) {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      m.n = indices.length; m.indices = true; m.tipo = indices.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    }
    gl.bindVertexArray(null);
    return m;
  }
  function dibujar(m, n = m.n, veces = 0) {
    gl.bindVertexArray(m.v);
    if (m.indices) veces ? gl.drawElementsInstanced(m.modo, n, m.tipo, 0, veces) : gl.drawElements(m.modo, n, m.tipo, 0);
    else veces ? gl.drawArraysInstanced(m.modo, 0, n, veces) : gl.drawArrays(m.modo, 0, n);
  }

  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  function textura(fuente, { w, h, interno = gl.RGBA8, formato = gl.RGBA, tipo = gl.UNSIGNED_BYTE, mapas = true, repite = false, fino = 0, punto = false } = {}) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, fuente);
    else gl.texImage2D(gl.TEXTURE_2D, 0, interno, formato, tipo, fuente);
    if (mapas) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, punto ? gl.NEAREST : mapas ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, punto ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (fino && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(fino, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return { t };
  }
  /** Un lienzo fuera de pantalla, con o sin profundidad. */
  function lienzo(w, h, { fino = false, fondo = false } = {}) {
    const color = textura(null, fino ? { w, h, interno: gl.RGBA16F, tipo: gl.HALF_FLOAT, mapas: false } : { w, h, mapas: false }), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color.t, 0);
    let r = null;
    if (fondo) {
      r = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r);
    }
    const bien = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { f, t: color.t, w, h, bien, soltar() { gl.deleteFramebuffer(f); gl.deleteTexture(color.t); if (r) gl.deleteRenderbuffer(r); } };
  }
  function sobre(l, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, l ? l.f : null);
    gl.viewport(0, 0, l ? l.w : w, l ? l.h : h);
  }
  /** Enciende o apaga solo si hace falta. */
  function con(que, si) {
    if (estado[que] === si) return;
    estado[que] = si;
    si ? gl.enable(gl[que]) : gl.disable(gl[que]);
  }
  return { gl, programa, enlazar, usar, malla, dibujar, textura, lienzo, sobre, con };
}

// ---------- azar que siempre da lo mismo ----------
export function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
