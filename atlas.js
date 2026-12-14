"use strict";
const $ = (id) => document.getElementById(id);
const canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  visor = $("visor");
const tipos = {
  mazmorra: [
    "Mazmorra",
    "Bastión de Ceniza",
    "Partición binaria (BSP) y pasillos rectos",
  ],
  cueva: [
    "Cueva",
    "Grutas de Escarcha",
    "Autómatas celulares y unión de cavernas",
  ],
  hibrido: ["Híbrido", "Minas de Uralia", "Salas BSP y cavernas naturales"],
};
let tipo = "mazmorra",
  nivel,
  zoom = 1,
  dx = 0,
  dy = 0,
  arrastre;
function tono(g, i) {
  return g.jefe
    ? "#ffcd55"
    : ["#77caff", "#b99bff", "#95ec9b", "#ff9761", "#f5edad"][i];
}
let pendiente = null;
let semillaVisible;
function ajustes() {
  const ancho = Number($("size").value),
    densidad = Number($("density").value);
  const semilla = $("seed").value.trim() || "0";
  const cierres = $("gates").checked ? Number($("count").value) : 0;
  $("opciones").hidden = !$("gates").checked;
  $("cuantas").textContent = cierres;
  $("boss").disabled = $("keys").disabled = !cierres;
  $("orden").hidden = !cierres;
  $("valor").textContent = ["Muy baja", "Baja", "Media", "Alta", "Muy alta"][
    densidad - 1
  ];
  return { ancho, densidad, semilla, cierres };
}
function programar() {
  ajustes();
  clearTimeout(pendiente);
  pendiente = setTimeout(actualizar, 150);
}
function actualizar() {
  clearTimeout(pendiente);
  pendiente = null;
  const { ancho, densidad, semilla, cierres } = ajustes();
  semillaVisible = semilla;
  nivel = generar({
    tipo,
    semilla,
    ancho,
    densidad,
    cierres,
    jefe: $("boss").checked,
  });
  $("destino").textContent = nivel.puertas.at(-1)?.jefe
    ? "Salida · Jefe"
    : "Salida";
  $("pares").replaceChildren();
  nivel.puertas.forEach((g, i) => {
    const item = document.createElement("span");
    item.style.color = tono(g, i);
    item.textContent = i + 1 + " · " + (g.jefe ? "Jefe" : "Puerta");
    $("pares").append(item);
  });
  $("infoRuta").textContent =
    "Cada llave abre el candado de su número. La ruta mínima recoge las llaves obligatorias." +
    (nivel.tesoro ? " La llave T abre el cofre especial opcional." : "");
  const { w, h, ruta, cofres, suelo } = nivel;
  $("bioma").textContent = tipos[tipo][0];
  $("nombre").textContent = tipos[tipo][1];
  $("metodo").textContent = tipos[tipo][2];
  $("dim").textContent = w + " × " + h;
  $("area").textContent = Math.round((100 * suelo) / (w * h)) + " %";
  $("dist").textContent = ruta.length - 1 + " pasos";
  $("num").textContent = cofres.length;
  canvas.setAttribute(
    "aria-label",
    tipos[tipo][0] +
      " de " +
      w +
      " por " +
      h +
      " con " +
      cofres.length +
      " cofres y " +
      (ruta.length - 1) +
      " pasos entre entrada y salida",
  );
  restablecer();
  dibujar();
}
function dibujar() {
  const { w, h, mapa, entrada, salida, ruta, cofres, luces } = nivel;
  const t = 16,
    W = w * t,
    H = h * t;
  canvas.width = W;
  canvas.height = H;
  const rand = azarDe("textura" + semillaVisible),
    elegir = (a) => a[Math.floor(rand() * a.length)];
  const rect = (x, y, l, a, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, l, a);
  };
  const pos = (p) => [((p % w) + 0.5) * t, (Math.floor(p / w) + 0.5) * t];
  function halo(x, y, r, c) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, c);
    grad.addColorStop(1, "transparent");
    rect(x - r, y - r, 2 * r, 2 * r, grad);
  }
  function poligono(x, y, puntos, c) {
    ctx.beginPath();
    for (let i = 0; i < puntos.length; i += 2)
      ctx.lineTo(x + puntos[i], y + puntos[i + 1]);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
  }
  rect(0, 0, W, H, "#0b1115");
  for (let i = 0; i < w * h * 2; i++)
    rect(Math.floor(rand() * W), Math.floor(rand() * H), 2, 2, "#192227");
  const vecinos = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x,
        X = x * t,
        Y = y * t,
        v = mapa[p];
      if (v) continue;
      const cerca = vecinos.map((d) => mapa[p + d]).find(Boolean);
      if (!cerca) continue;
      if (cerca === 1) {
        rect(X, Y, 16, 16, "#302e2b");
        rect(
          X + 1,
          Y + 1,
          15,
          12,
          elegir(["#655c4f", "#706452", "#625b50", "#756957"]),
        );
        rect(X + 1, Y + 1, 15, 2, "#91816b");
        rect(X + 1, Y + 3, 2, 9, "#817460");
        if (mapa[p + w]) rect(X, Y + 11, 16, 5, "#39322b");
        if (rand() < 0.4) rect(X + 5, Y + 6, 5, 2, "#504c43");
      } else {
        rect(X, Y, t, t, "#16262b");
        for (let i = 0; i < 4; i++) {
          const a = X + (i % 2) * 8,
            b = Y + (i >> 1) * 8;
          rect(a + 1, b + 1, 7, 6, elegir(["#263d42", "#36535a", "#24383f"]));
          rect(a + 2, b, 5, 2, "#486469");
        }
      }
    }
  for (let p = 0; p < mapa.length; p++) {
    if (!mapa[p]) continue;
    const x = (p % w) * t,
      y = Math.floor(p / w) * t,
      cueva = mapa[p] === 2;
    if (cueva) {
      rect(x, y, t, t, elegir(["#567d7e", "#5b8283", "#577e7e", "#598080"]));
      for (let i = 0; i < 4; i++)
        rect(
          x + Math.floor(rand() * 13),
          y + Math.floor(rand() * 14),
          3,
          2,
          elegir(["#6e9995", "#486d70"]),
        );
      for (const [d, a, b, c] of [
        [-1, 0, 0, 1],
        [1, 16, 0, -1],
      ])
        if (!mapa[p + d]) {
          for (let j = 0; j < 16; j += 4)
            rect(x + a, y + j, c * Math.floor(rand() * 6), 4, "#314e55");
        }
    } else {
      rect(x, y, t, t, "#827862");
      rect(
        x + 1,
        y + 1,
        15,
        15,
        elegir(["#b2a183", "#bcab8b", "#af9f82", "#b6a788", "#c1af90"]),
      );
      rect(x + 1, y + 1, 15, 1, "#cebc9c");
      if (rand() < 0.4) rect(x + 5, y + 7, 4, 2, "#9b8c74");
    }
    if (!mapa[p - w]) {
      rect(x, y, t, 6, "#110f183d");
      rect(x, y, t, 3, "#140f193d");
    }
    if (!mapa[p - 1]) rect(x, y, 3, t, "#0e111732");
  }
  for (const p of luces) {
    const [x, a] = pos(p),
      y = a - 9,
      azul = mapa[p] === 2;
    ctx.globalCompositeOperation = "screen";
    halo(x, y, 55, azul ? "#2acafd9c" : "#ff9220ce");
    ctx.globalCompositeOperation = "source-over";
    rect(x - 3, y - 3, 6, 12, "#292321");
    rect(x - 4, y - 8, 8, 10, azul ? "#39d8ed" : "#ff9416");
    rect(x - 2, y - 12, 4, 12, azul ? "#aeffff" : "#fff3a7");
  }
  if ($("grid").checked) {
    for (let x = 0; x < W; x += t) rect(x, 0, 1, H, "#e1faff42");
    for (let y = 0; y < H; y += t) rect(0, y, W, 1, "#e1faff42");
  }
  $("leyRuta").hidden = !$("route").checked;
  if ($("route").checked) {
    ctx.beginPath();
    ruta.forEach((p) => ctx.lineTo(...pos(p)));
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2e2018";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = "#ffe194";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  $("leyCofre").hidden = !$("loot").checked;
  if ($("loot").checked)
    for (const p of cofres) {
      const [x, y] = pos(p);
      rect(x - 15, y - 11, 30, 24, "#2c1a17");
      rect(x - 12, y - 8, 24, 17, "#ffcb59");
      rect(x - 9, y - 5, 18, 12, "#a45222");
      rect(x - 12, y - 1, 24, 3, "#402222");
      rect(x - 3, y - 2, 6, 6, "#ffea8c");
    }
  // Los umbrales de madera no interrumpen el paso.
  for (const p of nivel.normales) {
    const [x, y] = pos(p);
    ctx.save();
    ctx.translate(x, y);
    if (!mapa[p + 1]) ctx.rotate(Math.PI / 2);
    for (const lado of [-1, 1]) {
      rect(-6, lado * 10 - 4, 12, 8, "#25160f");
      rect(-4, lado * 10 - 2, 8, 4, "#e39e60");
    }
    ctx.restore();
  }
  function marca(p, color, letra, llave) {
    const [x, y] = pos(p);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#10171c";
    if (llave) {
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fillStyle = "#10171c";
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-9, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      rect(-11, 0, 4, 4, "#10171c");
      rect(-11, -11, 4, 10, color);
      rect(-9, -10, 5, 3, color);
    } else {
      rect(-19, -11, 38, 28, "#10171c");
      rect(-16, -8, 32, 22, color);
      rect(-12, -22, 24, 14, "#10171c");
      rect(-9, -19, 18, 11, color);
      rect(-5, -15, 10, 7, "#10171c");
      ctx.fillStyle = "#10171c";
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 21px monospace";
    ctx.fillText(letra, llave ? 6 : 0, llave ? 1 : 4);
    ctx.restore();
  }
  const visibles = $("keys").checked;
  nivel.puertas.forEach((g, i) => {
    const color = tono(g, i);
    marca(g.p, color, i + 1, false);
    if (visibles) marca(g.llave, color, i + 1, true);
  });
  if (nivel.tesoro && $("loot").checked) {
    const [x, y] = pos(nivel.tesoro.p);
    rect(x - 15, y - 12, 30, 4, "#ffb3ec");
    rect(x - 10, y - 19, 20, 7, "#ffb3ec");
    rect(x - 6, y - 16, 12, 4, "#41182c");
    rect(x - 5, y - 4, 10, 10, "#ffb3ec");
    if (visibles) marca(nivel.tesoro.llave, "#ffb3ec", "T", true);
  }
  $("leyAbierta").hidden = !nivel.normales.length;
  $("leyLlave").hidden = !nivel.puertas.length || !visibles;
  $("leyPuerta").hidden = !nivel.puertas.length;
  $("leyTesoro").hidden = !nivel.tesoro || !$("loot").checked;
  for (const p of [entrada, salida]) {
    const [x, y] = pos(p),
      entrar = p === entrada;
    const color = entrar ? "#45e7bd" : "#ff7359";
    halo(x, y, 42, "#090e15");
    for (const [r, c] of [
      [20, "#10181c"],
      [16, color],
      [10, "#14292a"],
    ]) {
      if (entrar) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      } else poligono(x, y, [0, -r - 3, r + 3, 0, 0, r + 3, -r - 3, 0], c);
    }
    if (!entrar && nivel.puertas.at(-1)?.jefe) {
      poligono(
        x,
        y,
        [-8, -5, -4, -1, 0, -7, 4, -1, 8, -5, 6, 5, -6, 5],
        "#ffcd55",
      );
    } else rect(x - 4, y - 4, 8, 8, color);
  }
}
function ajustar() {
  const limX = (visor.clientWidth * (zoom - 1)) / 2,
    limY = (visor.clientHeight * (zoom - 1)) / 2;
  dx = Math.max(-limX, Math.min(limX, dx));
  dy = Math.max(-limY, Math.min(limY, dy));
  canvas.style.transform =
    "translate(" + dx + "px," + dy + "px) scale(" + zoom + ")";
  $("reset").textContent = Math.round(zoom * 100) + "%";
  $("menos").disabled = zoom <= 1;
  $("mas").disabled = zoom >= 4;
  visor.style.touchAction = zoom > 1 ? "none" : "pan-y";
  canvas.style.cursor = zoom > 1 ? "grab" : "default";
}
function restablecer() {
  zoom = 1;
  dx = 0;
  dy = 0;
  ajustar();
}
function nuevo() {
  $("seed").value = String(100000 + Math.floor(Math.random() * 900000));
  actualizar();
}
for (const btn of document.querySelectorAll("[data-tipo]"))
  btn.onclick = () => {
    tipo = btn.dataset.tipo;
    document
      .querySelectorAll("[data-tipo]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    programar();
  };
$("gates").onchange = $("boss").onchange = programar;
$("count").oninput = programar;
$("seed").oninput = $("size").onchange = $("density").oninput = programar;
$("seed").onblur = () => {
  $("seed").value = $("seed").value.trim() || "0";
};
$("seed").onkeydown = (e) => {
  if (e.key === "Enter") $("seed").blur();
};
$("random").onclick = nuevo;
for (const k of ["loot", "route", "grid", "keys"]) $(k).onchange = dibujar;
$("png").onclick = () => {
  if (pendiente !== null) actualizar();
  const link = document.createElement("a");
  link.download =
    "uralia-" +
    tipo +
    "-" +
    semillaVisible.replace(/[^\w-]/g, "_") +
    "-p" +
    nivel.puertas.length +
    ".png";
  link.href = canvas.toDataURL();
  link.click();
};
$("reset").onclick = restablecer;
$("mas").onclick = () => {
  zoom += 0.5;
  ajustar();
};
$("menos").onclick = () => {
  zoom -= 0.5;
  ajustar();
};
visor.onpointerdown = (e) => {
  if (zoom <= 1) return;
  visor.setPointerCapture(e.pointerId);
  arrastre = [e.clientX - dx, e.clientY - dy];
};
visor.onpointermove = (e) => {
  if (arrastre) {
    dx = e.clientX - arrastre[0];
    dy = e.clientY - arrastre[1];
    ajustar();
  }
};
visor.onlostpointercapture = () => (arrastre = null);
function ampliar() {
  const grande = $("panel").classList.toggle("ampliado");
  $("full").setAttribute(
    "aria-label",
    grande ? "Cerrar vista ampliada" : "Ampliar mapa",
  );
  document.body.style.overflow = grande ? "hidden" : "";

  for (const el of document.querySelectorAll("header,aside,footer"))
    el.inert = grande;
  ajustar();
}
$("full").onclick = ampliar;
document.onkeydown = (e) => {
  if (e.key === "Escape" && $("panel").classList.contains("ampliado"))
    ampliar();
};
window.onresize = ajustar;
actualizar();
