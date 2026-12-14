"use strict";
function azarDe(texto) {
  let n = 2166136261;
  for (const c of texto) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return function () {
    n = (n + 0x6d2b79f5) | 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function generar({ tipo, semilla, ancho, densidad }) {
  const w = ancho,
    h = Math.round(w * 0.65),
    n = w * h,
    mitad = Math.floor(w / 2);
  const azar = azarDe(semilla + "|" + tipo + "|" + w + "|" + densidad);
  const entero = (a, b) => a + Math.floor(azar() * (b - a + 1));
  const mapa = new Uint8Array(n),
    salas = [];
  const id = (x, y) => y * w + x;
  function pinta(x, y, v = 1) {
    if (x >= 2 && y >= 2 && x < w - 2 && y < h - 2) mapa[id(x, y)] = v;
  }
  function pasillo(a, b) {
    let [x, y] = a;
    const horizontal = () => {
      while (x !== b[0]) {
        x += Math.sign(b[0] - x);
        pinta(x, y);
      }
    };
    const vertical = () => {
      while (y !== b[1]) {
        y += Math.sign(b[1] - y);
        pinta(x, y);
      }
    };
    if (azar() < 0.5) {
      horizontal();
      vertical();
    } else {
      vertical();
      horizontal();
    }
  }
  // BSP: una sala por hoja y una unión entre las dos ramas hermanas.
  function dividir(x, y, l, a) {
    const minimo = 15 - densidad;
    const horizontal = l >= 2 * minimo,
      vertical = a >= 2 * (minimo - 1);
    if (horizontal || vertical) {
      const ejeX = horizontal && (!vertical || l / a > 0.85 + azar() * 0.5);
      const corte = ejeX
        ? entero(minimo, l - minimo)
        : entero(minimo - 1, a - minimo + 1);
      const uno = dividir(x, y, ejeX ? corte : l, ejeX ? a : corte);
      const dos = ejeX
        ? dividir(x + corte, y, l - corte, a)
        : dividir(x, y + corte, l, a - corte);
      pasillo(uno, dos);
      return azar() < 0.5 ? uno : dos;
    }
    const sx = entero(Math.max(4, Math.floor(l * 0.51)), l - 3);
    const sy = entero(Math.max(4, Math.floor(a * 0.51)), a - 3);
    const ox = x + entero(1, l - sx - 1),
      oy = y + entero(1, a - sy - 1);
    for (let i = ox; i < ox + sx; i++)
      for (let j = oy; j < oy + sy; j++) pinta(i, j);
    const centro = [ox + (sx >> 1), oy + (sy >> 1)];
    salas.push(centro);
    return centro;
  }
  if (tipo !== "cueva") {
    dividir(1, 1, tipo === "hibrido" ? mitad - 1 : w - 2, h - 2);
    for (const a of salas)
      if (azar() < 0.29) {
        const dist = (b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
        const otro = salas
          .filter((b) => dist(b) > 1)
          .sort((u, v) => dist(u) - dist(v))[1];
        if (otro) pasillo(a, otro);
      }
  }
  const pasos = [1, -1, w, -w];
  function buscar(inicio, visitados) {
    const cola = [inicio],
      padre = new Int32Array(n).fill(-1);
    padre[inicio] = inicio;
    for (let i = 0; i < cola.length; i++) {
      const p = cola[i];
      if (visitados) visitados[p] = 1;
      for (const d of pasos)
        if (mapa[p + d] && padre[p + d] === -1) {
          padre[p + d] = p;
          cola.push(p + d);
        }
    }
    return { cola, padre, fin: cola.at(-1) };
  }
  if (tipo !== "mazmorra") {
    const izq = tipo === "hibrido" ? mitad + 1 : 2;
    const recorrer = (fn) => {
      for (let y = 2; y < h - 2; y++)
        for (let x = izq; x < w - 2; x++) fn(x, y, id(x, y));
    };
    recorrer(
      (x, y, p) => (mapa[p] = azar() < 0.484 + densidad * 0.009 ? 2 : 0),
    );
    for (let turno = 0; turno < 4; turno++) {
      const antes = mapa.slice();
      recorrer((x, y, p) => {
        let vecinos = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++)
            if (antes[p + j * w + i] === 2) vecinos++;
        mapa[p] = vecinos >= 5 ? 2 : 0;
      });
    }
    const visto = new Uint8Array(n),
      grupos = [];
    recorrer((x, y, p) => {
      if (!mapa[p] || visto[p]) return;
      const grupo = buscar(p, visto).cola;
      if (grupo.length < 12) grupo.forEach((q) => (mapa[q] = 0));
      else grupos.push(grupo);
    });
    if (!grupos.length) {
      const centro = id(Math.floor((izq + w) / 2), h >> 1);
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) mapa[centro + j * w + i] = 2;
      grupos.push(buscar(centro).cola);
    }
    // Une cada isla al suelo accesible más cercano, con túneles de roca.
    grupos.sort((a, b) => b.length - a.length);
    const unidos =
      tipo === "hibrido" ? buscar(mapa.indexOf(1)).cola : grupos.shift();
    for (const g of grupos) {
      let min = Infinity,
        desde,
        hasta;
      for (const p of g)
        for (const q of unidos) {
          const d =
            ((p % w) - (q % w)) ** 2 +
            (Math.floor(p / w) - Math.floor(q / w)) ** 2;
          if (d < min) {
            min = d;
            desde = p;
            hasta = q;
          }
        }
      let x = desde % w,
        y = Math.floor(desde / w);
      const tx = hasta % w,
        ty = Math.floor(hasta / w);
      while (x !== tx || y !== ty) {
        if (azar() < Math.abs(tx - x) / (Math.abs(tx - x) + Math.abs(ty - y)))
          x += Math.sign(tx - x);
        else y += Math.sign(ty - y);
        if (!mapa[id(x, y)]) pinta(x, y, x < izq ? 1 : 2);
        if (x >= izq && azar() < 0.7) pinta(x, y + 1, 2);
      }
      unidos.push(...g);
    }
  }
  // En un híbrido los extremos deben estar en terrenos distintos.
  const primero = buscar(mapa.findIndex(Boolean));
  const inicio =
    tipo === "hibrido"
      ? buscar(primero.cola.findLast((p) => mapa[p] === 2)).cola.findLast(
          (p) => mapa[p] === 1,
        )
      : primero.fin;
  const { padre, cola } = buscar(inicio);
  const fin =
    tipo === "hibrido" ? cola.findLast((p) => mapa[p] === 2) : cola.at(-1);
  const ruta = [fin];
  while (ruta.at(-1) !== inicio) ruta.push(padre[ruta.at(-1)]);
  if (tipo === "hibrido" || fin % w > inicio % w) ruta.reverse();
  if (cola.length !== mapa.reduce((s, v) => s + !!v, 0))
    throw Error("Mapa desconectado");
  const entrada = ruta[0],
    salida = ruta.at(-1);
  const ocupados = [entrada, salida];
  const cofres = [],
    luces = [],
    camino = new Set(ruta);
  const lejos = (a, b, r) =>
    Math.hypot((a % w) - (b % w), Math.floor(a / w) - Math.floor(b / w)) >= r;
  const libres = cola.filter(
    (p) => mapa[p] && !camino.has(p) && ocupados.every((q) => lejos(p, q, 4)),
  );
  for (
    let i = 0;
    i < libres.length * 2 && cofres.length < Math.round(w / 14);
    i++
  ) {
    const p = libres[entero(0, libres.length - 1)];
    if (pasos.every((d) => mapa[p + d]) && cofres.every((q) => lejos(p, q, 9)))
      cofres.push(p);
  }
  for (const p of cola) {
    if (
      mapa[p] &&
      !mapa[p - w] &&
      mapa[p + 1] &&
      mapa[p - 1] &&
      azar() < 0.24 &&
      [...ocupados, ...cofres, ...luces].every((q) =>
        lejos(p, q, 6),
      )
    )
      luces.push(p);
  }
  return {
    w,
    h,
    mapa,
    salas,
    entrada,
    salida,
    ruta,
    cofres,
    luces,
    suelo: mapa.filter(Boolean).length,
  };
}
if (typeof module !== "undefined") module.exports = { generar };
