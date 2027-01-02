// Decorados con capas de luz libres: cada capa se enciende y se apaga por separado. Reflejos en suelo, espejos y metal, niebla y marcador.
import * as T from 'three';

// maps: { capa: textura }. c.niveles: { capa: { value } }. espejo: { textura, matriz, limpio }
// celdas: objeto repetido muchas veces; cada copia trae sus niveles (iNivel) y, si quiere, el color de su luz interior (iDentro).
export function crearCapas(mapas, c, espejo, celdas, tono = {}) { // tono: { color, viveza } para apagar una parte del decorado
  const n = Object.keys(mapas), u = { cubo: c.cubo, cajaA: c.cajaA, cajaB: c.cajaB, centro: c.centro, huella: c.huella, espejando: c.espejando, niebla: c.niebla, densidad: c.densidad, tiempo: c.tiempo ?? { value: 0 }, tono: { value: new T.Color(tono.color ?? '#ffffff') }, viveza: { value: tono.viveza ?? 1 }, vidrio: { value: espejo?.vidrio ?? 0 }, espejo: { value: espejo?.textura ?? null }, aEspejo: { value: espejo?.matriz ?? null } };
  const orden = ['frio', 'ambar', 'rojo'], barre = n.includes('coche'); if (barre) u.barrido = c.barrido ?? { value: new T.Vector3(0, 9, 0) };
  for (const k of n) { u['m_' + k] = { value: mapas[k] }; u['n_' + k] = c.niveles[k]; u['t_' + k] = c.tintes?.[k] ?? { value: new T.Color(1, 1, 1) }; }
  return new T.ShaderMaterial({ side: celdas ? T.DoubleSide : T.FrontSide, ...(espejo?.vidrio && { transparent: true, blending: T.AdditiveBlending }),
    defines: { ...(barre && { BARRE: 1 }), ...(celdas && { CELDAS: 1 }), ...(espejo?.vidrio && { VIDRIO: 1 }), ...(espejo && { ESPEJO: 1 }), ...(espejo?.limpio && { LIMPIO: 1 }), ...(espejo?.charcos && { CHARCOS: 1 }) }, uniforms: u,
    vertexShader: `attribute vec4 color; varying vec4 vB; varying vec2 vUv; varying vec3 vP, vN;
      #ifdef CELDAS
      attribute vec4 iNivel, iDentro; varying vec4 vI, vD;
      #endif
      void main(){ vB = color; vUv = vec2(uv.x, 1. - uv.y); mat4 M = modelMatrix;
      #ifdef CELDAS
      M = M * instanceMatrix; vI = iNivel; vD = iDentro;
      #endif
      vec4 p = M * vec4(position, 1.); vP = p.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `${celdas ? 'varying vec4 vI, vD;' : ''} uniform sampler2D espejo; ${n.map(k => `uniform sampler2D m_${k}; uniform float n_${k}; uniform vec3 t_${k};`).join(' ')} uniform samplerCube cubo; uniform vec3 cajaA, cajaB, centro, niebla, huella[4]; uniform float densidad, espejando, tiempo, vidrio, viveza; uniform vec3 tono; uniform mat4 aEspejo; varying vec4 vB; varying vec2 vUv; varying vec3 vP, vN;
      #ifdef BARRE
      uniform vec3 barrido; // faros que pasan: dónde están, lo anchos que son y cuánto se notan las lamas
      float faros(){ float x = vP.x - vP.z * .35, a = (x - barrido.x) / barrido.y; return exp(-a * a * a * a) * mix(1., smoothstep(-.35, .25, sin((vP.y - vP.x * .22) * 75.4)), barrido.z); }
      #endif
      vec3 tope(vec3 c){ return c * min(1., 9. / max(max(c.r, max(c.g, c.b)), .001)); }
      float az(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float nube(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { vec2 e = floor(p), f = fract(p); f = f * f * (3. - 2. * f); s += a * mix(mix(az(e), az(e + vec2(1, 0)), f.x), mix(az(e + vec2(0, 1)), az(e + vec2(1, 1)), f.x), f.y); p = p * 2.1 + 7.3; a *= .5; } return s; }
      void main(){ vec3 c = vec3(0.); ${n.map(k => `if (n_${k} > 0.) { vec3 q = tope(texture2D(m_${k}, vUv).rgb) * n_${k} * t_${k}; ${k === 'coche' ? 'q *= faros();' : ''} ${celdas && orden.includes(k) ? (k === 'ambar' ? 'q *= vI.y; if (vD.x >= 0.) q = dot(tope(texture2D(m_ambar, vUv).rgb), vec3(.45)) * vD.rgb;' : `q *= vI.${'xyz'[orden.indexOf(k)]};`) : ''} c += q; }`).join(' ')}
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, viveza) * tono;
        vec3 V = cameraPosition - vP; float D = length(V); V /= D; vec3 N = normalize(vN); if (dot(N, V) < 0.) N = -N; float NV = clamp(dot(N, V), 0., 1.), rug = vB.a;
        #ifndef LIMPIO
        for (int i = 0; i < 4; i++) { vec2 q = vP.xz - huella[i].xy; c *= 1. - huella[i].z * exp(-max(vP.y, 0.) * 14.) * (.62 * exp(-dot(q, q) / .012) + .25 * exp(-dot(q, q) / .07)); }
        #endif
        vec3 F = vB.rgb + (max(vec3(1. - rug), vB.rgb) - vB.rgb) * pow(1. - NV, 5.);
        #ifdef ESPEJO
        if (espejando < .5) { vec4 e = aEspejo * vec4(vP, 1.); vec2 g = e.xy / e.w;
          #ifdef LIMPIO
          #ifdef VIDRIO
          // Cristal de noche: se suma el reflejo a lo que hay fuera, y gotas que resbalan.
          vec2 q = vec2(vP.z + vP.x, vP.y); float gota = 0.; vec2 ds = vec2(0.);
          for (int k = 0; k < 3; k++) { float fk = float(k), an = 26. + 17. * fk; vec2 p = vec2(q.x * an, 0.); float col = floor(p.x), h = az(vec2(col, 3. + fk)), y = q.y * (3.2 + fk) + tiempo * (.55 + 1.1 * h) + h * 9.; vec2 ce = vec2(col, floor(y)), l = vec2(fract(p.x) - .5 - (az(ce) - .5) * .5, fract(y) - .3); float si = step(.45, az(ce + 5.1)), m = si * smoothstep(.20, .04, length(l * vec2(1., 2.6))), cola = si * smoothstep(.09, .0, abs(l.x)) * smoothstep(0., .1, l.y) * smoothstep(.65, .1, l.y); gota += m + cola * .35; ds += l * m; }
          vec2 pq = q * 95.; vec2 ce = floor(pq); float fina = step(.80, az(ce)) * smoothstep(.34, .10, length(fract(pq) - .5 - (vec2(az(ce + 1.7), az(ce + 9.2)) - .5) * .4));
          vec3 luz = c; c = tope(texture2D(espejo, g + ds * .05).rgb) * vidrio * (1. - .35 * min(1., gota)) + (gota * .9 + fina * .45) * (luz * 1.2 + vec3(.010, .016, .032));
          #else
          c = tope(texture2D(espejo, g).rgb) * vec3(.80, .82, .79);
          #endif
          #else
          float agua = 0.;
          #ifdef CHARCOS
          float k = nube(vP.xz * .62 + 3.1); agua = smoothstep(.50, .565, k); g += (vec2(nube(vP.xz * 5.), nube(vP.zx * 5.)) - .47) * mix(.030, .004, agua);
          #endif
          float r = mix(rug, .03, agua), an = mix(.0004, .011, r); vec3 s = vec3(0.); float t = 0.;
          for (int i = -2; i <= 2; i++) for (int j = -3; j <= 3; j++) { float w = exp(-float(i * i) * .3 - float(j * j) * .16); s += w * min(texture2D(espejo, g + vec2(float(i), float(j) * 1.9) * an / max(.5, e.w * .35)).rgb, vec3(6.)); t += w; }
          c *= 1. - .45 * agua; float arriba = step(.7, N.y) * step(vP.y, .012); c += s / t * arriba * mix(1.1 * (1. - r) * (.05 + .95 * pow(1. - NV, 4.)), .10 + .90 * pow(1. - NV, 3.), agua);
          #endif
        }
        #else
        if (rug < .75) { vec3 R = reflect(-V, N), a = (cajaA - vP) / R, b = (cajaB - vP) / R, m = max(a, b); float t = max(0., min(m.x, min(m.y, m.z))); c *= 1. - .5 * vB.r * step(.1, vB.r); c += min(textureLod(cubo, (vP + R * t - centro) * vec3(-1, 1, 1), 1. + rug * 6.5).rgb, vec3(5.)) * F * (1. - rug * .55); }
        #endif
        #ifndef VIDRIO
        c = mix(niebla, c, exp(-densidad * densidad * D * D));
        #endif
        gl_FragColor = vec4(c, 1.); }`
  });
}

// Reflejo plano en cualquier superficie: suelo, espejo de pared...
export function crearEspejo(r, s, w, h, punto, normal) {
  const rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 2 }), k = new T.PerspectiveCamera(), matriz = new T.Matrix4(), plano = new T.Plane(), P = new T.Vector3(...punto), N = new T.Vector3(...normal), q = new T.Vector4(), pc = new T.Vector4();
  return { textura: rt.texture, matriz, dibujar(c) {
    c.updateMatrixWorld(); const ojo = new T.Vector3().setFromMatrixPosition(c.matrixWorld), rot = new T.Matrix4().extractRotation(c.matrixWorld), v = P.clone().sub(ojo); if (v.dot(N) > 0) return;
    v.reflect(N).negate().add(P); const m = P.clone().sub(new T.Vector3(0, 0, -1).applyMatrix4(rot).add(ojo)).reflect(N).negate().add(P);
    k.position.copy(v); k.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); k.lookAt(m); k.near = c.near; k.far = c.far; k.updateMatrixWorld(); k.projectionMatrix.copy(c.projectionMatrix);
    matriz.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    // Solo se dibuja lo que está delante del espejo.
    plano.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(k.matrixWorldInverse); pc.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant); const e = k.projectionMatrix.elements;
    q.set((Math.sign(pc.x) + e[8]) / e[0], (Math.sign(pc.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pc.multiplyScalar(2 / pc.dot(q)); e[2] = pc.x; e[6] = pc.y; e[10] = pc.z + 1 - .003; e[14] = pc.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    r.setRenderTarget(rt); r.clear(); r.render(s, k); r.setRenderTarget(null);
  } };
}

// Marcador de planta de siete segmentos.
export function crearMarcador(d) {
  const W = 256, H = 112, l = document.createElement('canvas'); l.width = W; l.height = H; const g = l.getContext('2d'), t = new T.CanvasTexture(l); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const o = new T.Mesh(new T.PlaneGeometry(d.ancho, d.alto), new T.MeshBasicMaterial({ map: t, color: new T.Color(1, 1, 1).multiplyScalar(d.brillo ?? 3) })); o.position.set(...d.centro); o.rotation.y = (d.giro ?? 0) * Math.PI / 180;
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' }, R = { a: [8, 0, 32, 9], b: [39, 8, 9, 30], c: [39, 46, 9, 30], d: [8, 75, 32, 9], e: [0, 46, 9, 30], f: [0, 8, 9, 30], g: [8, 37.5, 32, 9] }; let puesto = null;
  if (d.reloj) return { o, poner(v) {
    if (puesto === v) return; puesto = v; g.fillStyle = '#0a0202'; g.fillRect(0, 0, W, H); const n = v.padStart(5, ' '); let x = v.length < 5 ? -24 : 6;
    for (const k of n) { if (k === ':') { g.fillStyle = '#ff3a12'; g.fillRect(x + 2, 34, 9, 9); g.fillRect(x + 2, 68, 9, 9); x += 22; continue; } for (const [m, q] of Object.entries(R)) { g.fillStyle = SEG[k]?.includes(m) ? '#ff3a12' : '#1d0503'; g.fillRect(x + q[0], 14 + q[1], q[2], q[3]); } x += 57; }
    t.needsUpdate = true;
  } };
  return { o, poner(v, flecha) {
    if (puesto === v + flecha) return; puesto = v + flecha; g.fillStyle = '#0a0202'; g.fillRect(0, 0, W, H); const x0 = 166 - [...v].length * 31;
    [...v].forEach((k, i) => { for (const [n, q] of Object.entries(R)) { g.fillStyle = SEG[k]?.includes(n) ? '#ff3a12' : '#1d0503'; g.fillRect(x0 + i * 62 + q[0], 14 + q[1], q[2], q[3]); } });
    g.fillStyle = flecha ? '#ff3a12' : '#1d0503'; g.beginPath(); g.moveTo(26, 42); g.lineTo(66, 42); g.lineTo(46, 76); g.fill(); t.needsUpdate = true;
  } };
}
