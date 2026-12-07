// Lampwick Pier — a short original point-and-click adventure.
// Foggy wooden pier at dusk. Light the lamp so the boat can find the dock.

const W = 1280;
const H = 800;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");
const shotSeed = Number(params.get("seed") || 1) || 1;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(shotSeed);

const START_LINE = "The boat's due, and the lamp's gone dark.";
const END_LINE = "There. They'll see the pier now.";

const state = {
  hasOil: false,
  hasWick: false,
  lampLit: false,
  selected: null,
  dialogue: START_LINE,
  speaker: "Keeper Bram",
  hover: null,
  boatVisible: false,
  itemsUsed: false,
};

if (shotMode === "play") {
  state.hasOil = true;
  state.hasWick = true;
  state.dialogue = "Oil and a dry wick. The housing is still cold.";
} else if (shotMode === "end") {
  state.hasOil = true;
  state.hasWick = true;
  state.lampLit = true;
  state.boatVisible = true;
  state.itemsUsed = true;
  state.dialogue = END_LINE;
}

const HOTSPOTS = [
  { id: "lamp", label: "Lamp", x: 686, y: 188, w: 108, h: 178 },
  { id: "crate", label: "Tackle crate", x: 196, y: 468, w: 168, h: 122 },
  { id: "coat", label: "Coat", x: 996, y: 292, w: 126, h: 196 },
  { id: "booth", label: "Ticket window", x: 1088, y: 268, w: 118, h: 150 },
];

const INV = {
  x: 40,
  y: 718,
  w: 1200,
  h: 66,
};

let mouse = { x: 0, y: 0 };
let pointerOnHotspot = false;
const frozen = shotMode ? 1.25 : null;
let clock = 0;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function hitHotspot(x, y) {
  for (const h of HOTSPOTS) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function hitInventory(x, y) {
  const slotW = 220;
  const slotH = 50;
  const baseX = INV.x + 170;
  const baseY = INV.y + 8;
  const oil = { id: "oil", x: baseX, y: baseY, w: slotW, h: slotH };
  const wick = { id: "wick", x: baseX + slotW + 16, y: baseY, w: slotW, h: slotH };
  const slots = [];
  if (state.hasOil) slots.push(oil);
  if (state.hasWick) slots.push(wick);
  for (const s of slots) {
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s;
  }
  return null;
}

function setDialogue(text) {
  state.dialogue = text;
}

function tryLightLamp() {
  if (state.lampLit) {
    setDialogue(END_LINE);
    return;
  }
  if (state.hasOil && state.hasWick) {
    state.lampLit = true;
    state.boatVisible = true;
    state.itemsUsed = true;
    state.selected = null;
    setDialogue(END_LINE);
    return;
  }
  if (!state.hasOil && !state.hasWick) {
    setDialogue("Glass is black. I'll need oil, and a wick that isn't damp.");
  } else if (!state.hasOil) {
    setDialogue("The wick is dry, but the reservoir is empty.");
  } else {
    setDialogue("There's oil in the can. Still need something that will catch.");
  }
}

function onClick(x, y) {
  const inv = hitInventory(x, y);
  if (inv) {
    if (state.itemsUsed) {
      setDialogue("They've done their work.");
      return;
    }
    state.selected = state.selected === inv.id ? null : inv.id;
    if (state.selected === "oil") setDialogue("An oil can, still heavy. Click the lamp to pour it.");
    if (state.selected === "wick") setDialogue("A dry wick, tucked in the coat. Click the lamp to set it.");
    return;
  }

  const spot = hitHotspot(x, y);
  if (!spot) {
    state.selected = null;
    return;
  }

  if (spot.id === "crate") {
    if (state.hasOil) {
      setDialogue("Nothing else in the crate but wet line and a cracked float.");
    } else {
      state.hasOil = true;
      setDialogue("An oil can, tucked under the netting. Still a splash left.");
    }
    return;
  }

  if (spot.id === "coat") {
    if (state.hasWick) {
      setDialogue("Just a damp coat on the hook now. The wick is already in hand.");
    } else {
      state.hasWick = true;
      setDialogue("A dry wick in the inner pocket. Someone planned for a night like this.");
    }
    return;
  }

  if (spot.id === "lamp") {
    tryLightLamp();
    return;
  }

  if (spot.id === "booth") {
    setDialogue("The ticket window is shut. Last ferry was marked dusk, chalk already smeared.");
  }
}

function onKey(event) {
  if (event.key === "Escape") {
    state.selected = null;
    return;
  }
  if (event.key === "1" && state.hasOil && !state.itemsUsed) {
    state.selected = "oil";
    setDialogue("An oil can, still heavy. Click the lamp to pour it.");
  }
  if (event.key === "2" && state.hasWick && !state.itemsUsed) {
    state.selected = "wick";
    setDialogue("A dry wick, tucked in the coat. Click the lamp to set it.");
  }
  if ((event.key === "Enter" || event.key === " ") && (state.selected || (state.hasOil && state.hasWick))) {
    tryLightLamp();
    event.preventDefault();
  }
}

canvas.addEventListener("mousemove", (event) => {
  mouse = canvasPoint(event);
  const spot = hitHotspot(mouse.x, mouse.y);
  const inv = hitInventory(mouse.x, mouse.y);
  state.hover = spot ? spot.id : inv ? inv.id : null;
  pointerOnHotspot = Boolean(spot || inv);
  canvas.style.cursor = pointerOnHotspot ? "pointer" : "default";
});

canvas.addEventListener("click", (event) => {
  const p = canvasPoint(event);
  onClick(p.x, p.y);
});

window.addEventListener("keydown", onKey);

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function shade(r, g, b, a = 1) {
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

function paintBlob(x, y, rx, ry, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

const grain = document.createElement("canvas");
grain.width = 128;
grain.height = 128;
(function paintGrain() {
  const gctx = grain.getContext("2d");
  const img = gctx.createImageData(128, 128);
  const r = mulberry32(shotSeed + 91);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 90 + (r() * 80) | 0;
    img.data[i] = n;
    img.data[i + 1] = n;
    img.data[i + 2] = n;
    img.data[i + 3] = 28;
  }
  gctx.putImageData(img, 0, 0);
})();

function drawGrain() {
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.35;
  const pat = ctx.createPattern(grain, "repeat");
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawVignette() {
  const v = ctx.createRadialGradient(W * 0.5, H * 0.42, 180, W * 0.5, H * 0.45, 820);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(4, 8, 10, 0.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function drawDistantShore() {
  ctx.fillStyle = "#0a1a20";
  ctx.beginPath();
  ctx.moveTo(0, 398);
  ctx.lineTo(180, 392);
  ctx.lineTo(260, 400);
  ctx.lineTo(400, 394);
  ctx.lineTo(520, 400);
  ctx.lineTo(700, 396);
  ctx.lineTo(900, 400);
  ctx.lineTo(W, 394);
  ctx.lineTo(W, 410);
  ctx.lineTo(0, 410);
  ctx.closePath();
  ctx.fill();
}


function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, 430);
  g.addColorStop(0, "#07141c");
  g.addColorStop(0.45, "#0c2a33");
  g.addColorStop(0.75, "#1c3d42");
  g.addColorStop(1, "#3a4034");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Dusty amber band at the horizon
  const hz = ctx.createLinearGradient(0, 330, 0, 430);
  hz.addColorStop(0, "rgba(80, 60, 30, 0)");
  hz.addColorStop(0.6, "rgba(150, 90, 40, 0.22)");
  hz.addColorStop(1, "rgba(60, 40, 24, 0.08)");
  ctx.fillStyle = hz;
  ctx.fillRect(0, 300, W, 140);

  // Soft painted cloud banks
  paintBlob(200, 140, 220, 50, "rgba(30, 50, 58, 0.45)");
  paintBlob(480, 110, 260, 44, "rgba(24, 44, 52, 0.4)");
  paintBlob(860, 150, 300, 56, "rgba(28, 46, 54, 0.38)");
  paintBlob(240, 200, 180, 36, "rgba(90, 70, 40, 0.12)");

  // Pale moon
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#d9e2d6";
  ctx.beginPath();
  ctx.arc(1080, 96, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.beginPath();
  ctx.arc(1080, 96, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWater() {
  const g = ctx.createLinearGradient(0, 400, 0, H);
  g.addColorStop(0, "#0a2a32");
  g.addColorStop(0.35, "#0c3338");
  g.addColorStop(1, "#07141c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 400, W, H - 400);

  const t = frozen ?? clock;
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const y = 420 + i * 18;
    const wobble = Math.sin(t * 0.6 + i * 0.7) * 6;
    ctx.strokeStyle = shade(20, 70, 78, 0.18 + (i % 3) * 0.04);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, y + Math.sin((x + wobble) * 0.02 + i) * 3);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Moon path on the water
  paintBlob(1080, 470, 70, 90, "rgba(200, 210, 200, 0.08)");
  if (state.lampLit) {
    paintBlob(766, 500, 50, 80, "rgba(255, 180, 70, 0.16)");
  }
}

function drawFog() {
  const t = frozen ?? clock;
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const x = (i * 190 + Math.sin(t * 0.15 + i) * 30) % (W + 200) - 80;
    const y = 300 + (i % 4) * 40;
    const rad = 160 + (i % 3) * 50;
    const fog = ctx.createRadialGradient(x, y, 10, x, y, rad);
    fog.addColorStop(0, "rgba(180, 205, 205, 0.16)");
    fog.addColorStop(1, "rgba(180, 205, 205, 0)");
    ctx.fillStyle = fog;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // Low bank across the water
  const bank = ctx.createLinearGradient(0, 360, 0, 520);
  bank.addColorStop(0, "rgba(170, 196, 196, 0)");
  bank.addColorStop(0.5, "rgba(170, 196, 196, 0.18)");
  bank.addColorStop(1, "rgba(170, 196, 196, 0.04)");
  ctx.fillStyle = bank;
  ctx.fillRect(0, 360, W, 180);
  ctx.restore();
  // Extra fog veils so the dusk reads as painted weather, not a flat fill
  paintBlob(320, 360, 280, 70, "rgba(190, 210, 210, 0.2)");
  paintBlob(900, 350, 320, 80, "rgba(190, 210, 210, 0.18)");
  paintBlob(640, 410, 400, 60, "rgba(180, 200, 200, 0.12)");
}

function drawPilings() {
  const posts = [70, 160, 300, 430, 860, 980, 1180];
  for (const x of posts) {
    ctx.fillStyle = "#2a1810";
    ctx.beginPath();
    ctx.roundRect(x, 430, 22, 230, 4);
    ctx.fill();
    ctx.fillStyle = "#3d2618";
    ctx.fillRect(x + 3, 430, 6, 230);
    // Water line stain
    ctx.fillStyle = "rgba(10, 30, 32, 0.45)";
    ctx.fillRect(x, 560, 22, 100);
    // Rope ring
    ctx.strokeStyle = "#6a4a2a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 11, 500, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPier() {
  // Deck receding toward the horizon
  ctx.fillStyle = "#3a2418";
  ctx.beginPath();
  ctx.moveTo(80, 800);
  ctx.lineTo(280, 500);
  ctx.lineTo(1000, 500);
  ctx.lineTo(1200, 800);
  ctx.closePath();
  ctx.fill();

  // Wet plank lines
  const r = mulberry32(shotSeed + 17);
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = lerp(500, 800, t * t);
    const left = lerp(280, 80, t * t);
    const right = lerp(1000, 1200, t * t);
    // Board tint
    ctx.fillStyle = shade(48 + r() * 28, 30 + r() * 16, 18 + r() * 8, 0.55);
    const nextY = lerp(500, 800, Math.min(1, ((i + 1) / 15) ** 2));
    ctx.fillRect(left, y, right - left, Math.max(4, nextY - y));
    ctx.strokeStyle = shade(22, 12, 8, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    // Wet shine
    if (r() > 0.45) {
      ctx.strokeStyle = shade(160, 130, 90, 0.12 + r() * 0.08);
      ctx.lineWidth = 1;
      ctx.beginPath();
      const sx = lerp(left, right, 0.2 + r() * 0.5);
      ctx.moveTo(sx, y + 1);
      ctx.lineTo(sx + 80 + r() * 120, y + 1);
      ctx.stroke();
    }
  }

  // Side rails
  ctx.strokeStyle = "#2a1810";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(250, 500);
  ctx.lineTo(40, 800);
  ctx.moveTo(1030, 500);
  ctx.lineTo(1240, 800);
  ctx.stroke();

  // Rope along the left rail
  ctx.strokeStyle = "#6a4a28";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(250, 492);
  ctx.quadraticCurveTo(140, 640, 50, 790);
  ctx.stroke();
}

function drawCrate() {
  const x = 210;
  const y = 490;
  ctx.fillStyle = "#5a3824";
  ctx.beginPath();
  ctx.roundRect(x, y, 150, 96, 4);
  ctx.fill();
  ctx.fillStyle = "#3a2418";
  ctx.fillRect(x, y + 28, 150, 8);
  ctx.fillRect(x, y + 60, 150, 8);
  ctx.fillRect(x + 18, y, 8, 96);
  ctx.fillRect(x + 124, y, 8, 96);
  // Rope / netting
  ctx.strokeStyle = "#8a6a4a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 8);
  ctx.quadraticCurveTo(x + 75, y - 28, x + 130, y - 6);
  ctx.stroke();
  // Lid edge
  ctx.fillStyle = "#6a462c";
  ctx.fillRect(x - 4, y - 10, 158, 14);
  if (!state.hasOil) {
    // Hint of a can inside the slightly open lid
    ctx.fillStyle = "#6a5a3a";
    ctx.fillRect(x + 58, y - 22, 28, 16);
    ctx.fillStyle = "#8a7a4a";
    ctx.fillRect(x + 66, y - 28, 8, 8);
  }
  // Stencil and corner iron
  ctx.fillStyle = "rgba(20, 12, 8, 0.45)";
  ctx.font = "700 11px serif";
  ctx.textAlign = "center";
  ctx.fillText("TACKLE", x + 75, y + 54);
  ctx.fillStyle = "#2a1c10";
  ctx.fillRect(x - 2, y - 2, 14, 14);
  ctx.fillRect(x + 138, y - 2, 14, 14);
  ctx.fillRect(x - 2, y + 84, 14, 14);
  ctx.fillRect(x + 138, y + 84, 14, 14);
}

function drawCoat() {
  const x = 1020;
  const y = 310;
  // Hook post
  ctx.fillStyle = "#2a1810";
  ctx.fillRect(x + 40, 250, 12, 280);
  ctx.fillStyle = "#6a5a4a";
  ctx.beginPath();
  ctx.arc(x + 46, 300, 8, 0, Math.PI * 2);
  ctx.fill();
  // Iron hook
  ctx.strokeStyle = "#8a7a60";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + 46, 314, 10, Math.PI * 1.1, Math.PI * 1.95);
  ctx.stroke();
  // Coat
  ctx.fillStyle = state.hasWick ? "#2c221c" : "#3a2a20";
  ctx.beginPath();
  ctx.moveTo(x + 46, 308);
  ctx.quadraticCurveTo(x - 10, 360, x + 4, 490);
  ctx.lineTo(x + 90, 490);
  ctx.quadraticCurveTo(x + 108, 360, x + 46, 308);
  ctx.fill();
  // Collar
  ctx.fillStyle = "#4a3428";
  ctx.beginPath();
  ctx.ellipse(x + 46, 330, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sleeve folds
  ctx.strokeStyle = "rgba(20, 12, 8, 0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 16, 400);
  ctx.quadraticCurveTo(x + 30, 430, x + 18, 470);
  ctx.moveTo(x + 76, 400);
  ctx.quadraticCurveTo(x + 68, 430, x + 80, 470);
  ctx.stroke();
  if (!state.hasWick) {
    // Pale wick end peeking from a pocket
    ctx.fillStyle = "#d8c8a0";
    ctx.fillRect(x + 58, 400, 7, 22);
  }
}

function drawBooth() {
  const x = 1090;
  const y = 250;
  ctx.fillStyle = "#3a2418";
  ctx.fillRect(x, y, 150, 270);
  ctx.fillStyle = "#2a1810";
  // Roof
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 20);
  ctx.lineTo(x + 75, y - 30);
  ctx.lineTo(x + 162, y + 20);
  ctx.closePath();
  ctx.fill();
  // Window
  ctx.fillStyle = "#0a1820";
  ctx.fillRect(x + 30, y + 50, 90, 110);
  ctx.strokeStyle = "#5a3824";
  ctx.lineWidth = 6;
  ctx.strokeRect(x + 30, y + 50, 90, 110);
  ctx.beginPath();
  ctx.moveTo(x + 75, y + 50);
  ctx.lineTo(x + 75, y + 160);
  ctx.moveTo(x + 30, y + 105);
  ctx.lineTo(x + 120, y + 105);
  ctx.stroke();
  // Faint interior
  ctx.fillStyle = "rgba(80, 50, 20, 0.25)";
  ctx.fillRect(x + 36, y + 56, 78, 98);
  // Weathered boards and a shut ticket ledge
  ctx.fillStyle = "#4a3020";
  for (let i = 0; i < 6; i++) ctx.fillRect(x + 6, y + 180 + i * 16, 138, 5);
  ctx.fillStyle = "#2a1810";
  ctx.fillRect(x + 20, y + 168, 110, 10);
  ctx.fillStyle = "#c8b080";
  ctx.font = "italic 11px serif";
  ctx.textAlign = "center";
  ctx.fillText("TICKETS", x + 75, y + 36);
}

function drawLamp() {
  const x = 730;
  const y = 200;
  // Post
  ctx.fillStyle = "#1a1410";
  ctx.fillRect(x + 28, 360, 16, 200);
  ctx.fillStyle = "#2a2018";
  ctx.fillRect(x + 20, 548, 32, 14);
  // Housing
  const glass = state.lampLit ? "#ffcc66" : "#14181c";
  ctx.fillStyle = "#1c1612";
  ctx.beginPath();
  ctx.moveTo(x, 220);
  ctx.lineTo(x + 72, 220);
  ctx.lineTo(x + 64, 360);
  ctx.lineTo(x + 8, 360);
  ctx.closePath();
  ctx.fill();
  // Glass panes
  ctx.fillStyle = glass;
  ctx.fillRect(x + 12, 232, 22, 110);
  ctx.fillRect(x + 38, 232, 22, 110);
  // Iron muntins
  ctx.strokeStyle = "#2a2018";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 36, 232);
  ctx.lineTo(x + 36, 342);
  ctx.moveTo(x + 12, 286);
  ctx.lineTo(x + 60, 286);
  ctx.stroke();
  if (state.lampLit) {
    ctx.fillStyle = "#fff3c0";
    ctx.globalAlpha = 0.7;
    ctx.fillRect(x + 16, 248, 14, 70);
    ctx.fillRect(x + 42, 248, 14, 70);
    ctx.globalAlpha = 1;
    const bloom = ctx.createRadialGradient(x + 36, 290, 8, x + 36, 290, 220);
    bloom.addColorStop(0, "rgba(255, 200, 90, 0.7)");
    bloom.addColorStop(0.35, "rgba(255, 160, 50, 0.22)");
    bloom.addColorStop(1, "rgba(255, 140, 40, 0)");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(x + 36, 290, 220, 0, Math.PI * 2);
    ctx.fill();
    // Light on the planks
    const pool = ctx.createRadialGradient(x + 36, 580, 10, x + 36, 600, 200);
    pool.addColorStop(0, "rgba(255, 180, 80, 0.35)");
    pool.addColorStop(1, "rgba(255, 180, 80, 0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(x + 36, 600, 200, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "rgba(80, 90, 90, 0.25)";
    ctx.fillRect(x + 16, 250, 14, 40);
  }
  // Cap
  ctx.fillStyle = "#2a2018";
  ctx.beginPath();
  ctx.moveTo(x - 8, 220);
  ctx.lineTo(x + 36, 196);
  ctx.lineTo(x + 80, 220);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 30, 184, 12, 16);
}

function drawKeeper() {
  const x = 600;
  const y = 350;
  // Legs / boots
  ctx.fillStyle = "#1a120e";
  ctx.beginPath();
  ctx.roundRect(x + 18, 500, 22, 70, 4);
  ctx.roundRect(x + 50, 500, 22, 70, 4);
  ctx.fill();
  ctx.fillStyle = "#2a1a12";
  ctx.fillRect(x + 14, 560, 30, 14);
  ctx.fillRect(x + 48, 560, 30, 14);

  // Coat
  const coat = ctx.createLinearGradient(x, y + 80, x + 100, y + 80);
  coat.addColorStop(0, "#2a221c");
  coat.addColorStop(0.45, "#3c2e24");
  coat.addColorStop(1, "#231a16");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x + 44, y + 70);
  ctx.quadraticCurveTo(x - 10, y + 140, x + 4, y + 160);
  ctx.lineTo(x + 8, 530);
  ctx.lineTo(x + 86, 530);
  ctx.lineTo(x + 90, y + 160);
  ctx.quadraticCurveTo(x + 108, y + 140, x + 52, y + 70);
  ctx.closePath();
  ctx.fill();

  // Shoulder cape of the oilskin, a distinct silhouette
  ctx.fillStyle = "#2e241c";
  ctx.beginPath();
  ctx.ellipse(x + 48, y + 108, 48, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coat hem flare and buttons
  ctx.strokeStyle = "#1a120e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 46, y + 90);
  ctx.lineTo(x + 46, 520);
  ctx.stroke();
  ctx.fillStyle = "#8a6a3a";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + 40, y + 120 + i * 28, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms
  ctx.fillStyle = "#2e241e";
  ctx.beginPath();
  ctx.roundRect(x - 4, y + 100, 22, 90, 8);
  ctx.roundRect(x + 76, y + 96, 22, 86, 8);
  ctx.fill();
  // Gloves
  ctx.fillStyle = "#1c1410";
  ctx.beginPath();
  ctx.roundRect(x - 6, y + 180, 24, 18, 6);
  ctx.roundRect(x + 76, y + 174, 24, 18, 6);
  ctx.fill();

  // Head
  ctx.fillStyle = "#4a3428";
  ctx.beginPath();
  ctx.ellipse(x + 48, y + 58, 20, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face in shadow
  ctx.fillStyle = "#2a1c16";
  ctx.beginPath();
  ctx.ellipse(x + 52, y + 64, 12, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sou'wester hat — distinct brim and rear flap
  ctx.fillStyle = "#1c1612";
  ctx.beginPath();
  ctx.ellipse(x + 48, y + 46, 34, 10, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 46, y + 36, 22, 16, -0.1, Math.PI, Math.PI * 2);
  ctx.fill();
  // Rear flap
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 44);
  ctx.quadraticCurveTo(x + 16, y + 70, x + 30, y + 78);
  ctx.lineTo(x + 40, y + 50);
  ctx.closePath();
  ctx.fill();

  if (state.lampLit) {
    // Warm rim along the coat, not a smear across the body
    ctx.strokeStyle = "rgba(255, 190, 90, 0.45)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 86, y + 120);
    ctx.quadraticCurveTo(x + 96, y + 200, x + 84, 520);
    ctx.stroke();
  }
}

function drawBoat() {
  if (!state.boatVisible) return;
  const x = 430;
  const y = 390;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "#12161a";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 70, y + 28, x + 170, y + 8);
  ctx.lineTo(x + 160, y - 8);
  ctx.quadraticCurveTo(x + 70, y + 8, x + 16, y - 14);
  ctx.closePath();
  ctx.fill();
  // Cabin
  ctx.fillRect(x + 70, y - 28, 50, 22);
  // Mast
  ctx.fillRect(x + 100, y - 70, 4, 50);
  ctx.strokeStyle = "#12161a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 102, y - 68);
  ctx.lineTo(x + 130, y - 20);
  ctx.stroke();
  // Masthead light
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(x + 102, y - 72, 3, 0, Math.PI * 2);
  ctx.fill();
  const glow = ctx.createRadialGradient(x + 102, y - 72, 1, x + 102, y - 72, 18);
  glow.addColorStop(0, "rgba(255, 220, 140, 0.8)");
  glow.addColorStop(1, "rgba(255, 220, 140, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x + 102, y - 72, 18, 0, Math.PI * 2);
  ctx.fill();
  // Cabin window and a short wake
  ctx.fillStyle = "rgba(255, 200, 100, 0.55)";
  ctx.fillRect(x + 80, y - 22, 12, 8);
  ctx.strokeStyle = "rgba(200, 220, 220, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 10);
  ctx.quadraticCurveTo(x - 20, y + 24, x - 50, y + 18);
  ctx.stroke();
  ctx.restore();
}

function drawHotspotChrome() {
  const t = frozen ?? clock;
  const pulse = 0.45 + Math.sin(t * 2) * 0.12;
  for (const h of HOTSPOTS) {
    if (h.id === "booth") continue; // optional; keep the required three obvious
    const active = state.hover === h.id;
    ctx.save();
    ctx.strokeStyle = shade(255, 190, 80, active ? 0.95 : 0.55 + pulse * 0.25);
    ctx.lineWidth = active ? 3 : 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.roundRect(h.x, h.y, h.w, h.h, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    // Label chip
    const label = h.label;
    ctx.font = "600 15px serif";
    const tw = ctx.measureText(label).width;
    let lx = h.x + h.w / 2 - tw / 2 - 8;
    let ly = h.y + h.h + 6;
    if (h.id === "lamp") {
      // Keep the chip off the iron post
      lx = h.x - tw - 28;
      ly = h.y + 80;
    }
    ctx.fillStyle = "rgba(12, 20, 22, 0.78)";
    ctx.beginPath();
    ctx.roundRect(lx, ly, tw + 16, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#ffd27a";
    ctx.textBaseline = "middle";
    ctx.fillText(label, lx + 8, ly + 11);
    ctx.restore();
  }
  // Booth gets a quieter outline so four spots exist without crowding the three
  const booth = HOTSPOTS.find((h) => h.id === "booth");
  if (booth) {
    ctx.save();
    ctx.strokeStyle = shade(255, 190, 80, state.hover === "booth" ? 0.8 : 0.28);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.strokeRect(booth.x, booth.y, booth.w, booth.h);
    ctx.restore();
  }
}

function drawTitle() {
  if (shotMode && shotMode !== "start") return;
  if (!shotMode && (state.hasOil || state.hasWick || state.lampLit)) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(8, 16, 18, 0.35)";
  ctx.font = "700 64px serif";
  ctx.fillText("LAMPWICK PIER", W / 2 + 2, 86);
  ctx.fillStyle = "#f0e2c0";
  ctx.fillText("LAMPWICK PIER", W / 2, 84);
  ctx.font = "italic 20px serif";
  ctx.fillStyle = "#c8b894";
  ctx.fillText("A dusk watch on the foggy dock", W / 2, 118);
  ctx.restore();
}

function drawOilCan(x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Body of a squat metal can
  ctx.fillStyle = "#8a7a3a";
  ctx.beginPath();
  ctx.roundRect(-14, -12, 26, 28, 3);
  ctx.fill();
  ctx.fillStyle = "#c8b060";
  ctx.beginPath();
  ctx.ellipse(-1, -12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = "#c8b060";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-14, 0, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Spout
  ctx.fillStyle = "#6a5a28";
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(24, -14);
  ctx.lineTo(24, -8);
  ctx.lineTo(12, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e0d080";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-14, -12, 26, 28);
  ctx.restore();
}

function drawWick(x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Small open tin
  ctx.fillStyle = "#3a2a1c";
  ctx.beginPath();
  ctx.ellipse(0, 8, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a4030";
  ctx.beginPath();
  ctx.ellipse(0, 4, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coiled dry wick
  ctx.strokeStyle = "#e8d8b0";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 2, 7, 0, Math.PI * 1.7);
  ctx.stroke();
  ctx.fillStyle = "#f0e2c0";
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.quadraticCurveTo(12, -16, 4, -18);
  ctx.quadraticCurveTo(2, -8, 6, 0);
  ctx.fill();
  ctx.restore();
}

function drawInventory() {
  const { x, y, w, h } = INV;
  ctx.fillStyle = "rgba(14, 18, 16, 0.88)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(200, 160, 80, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#d8c8a0";
  ctx.font = "600 16px serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("INVENTORY", x + 18, y + h / 2);

  const slotW = 220;
  const slotH = 50;
  const baseX = x + 170;
  const baseY = y + 8;

  function slot(sx, sy, filled, selected, drawItem, caption) {
    ctx.fillStyle = filled ? "rgba(40, 32, 20, 0.9)" : "rgba(24, 26, 24, 0.7)";
    ctx.beginPath();
    ctx.roundRect(sx, sy, slotW, slotH, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? "#ffe08a" : "rgba(180, 150, 80, 0.35)";
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    if (filled) {
      drawItem(sx + 30, sy + 26, 1.15);
      ctx.fillStyle = "#f0e2c0";
      ctx.font = "600 16px serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(caption, sx + 58, sy + 26);
    } else {
      ctx.fillStyle = "rgba(200, 200, 180, 0.28)";
      ctx.font = "italic 15px serif";
      ctx.textAlign = "center";
      ctx.fillText("empty", sx + slotW / 2, sy + slotH / 2);
    }
  }

  const oilUsed = state.itemsUsed && state.hasOil;
  const wickUsed = state.itemsUsed && state.hasWick;
  slot(baseX, baseY, state.hasOil, state.selected === "oil", drawOilCan, oilUsed ? "Oil can (used)" : "Oil can");
  slot(baseX + slotW + 16, baseY, state.hasWick, state.selected === "wick", drawWick, wickUsed ? "Dry wick (used)" : "Dry wick");
  // Two more empty slots so it reads as a full strip
  slot(baseX + (slotW + 16) * 2, baseY, false, false, () => {}, "");
  slot(baseX + (slotW + 16) * 3, baseY, false, false, () => {}, "");
}

function drawDialogue() {
  const x = 40;
  const y = 632;
  const w = 1200;
  const h = 74;
  ctx.fillStyle = "rgba(10, 14, 16, 0.9)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(200, 160, 80, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#e0b050";
  ctx.font = "600 15px serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(state.speaker, x + 20, y + 10);

  ctx.fillStyle = "#f4ead0";
  ctx.font = "500 22px serif";
  ctx.fillText(state.dialogue, x + 20, y + 32);
}

function drawScene() {
  drawSky();
  drawWater();
  drawDistantShore();
  drawFog();
  drawPilings();
  drawBoat();
  drawPier();
  drawBooth();
  drawCrate();
  drawCoat();
  drawKeeper();
  drawLamp();
  drawHotspotChrome();
  drawTitle();
  drawDialogue();
  drawInventory();
  drawGrain();
  drawVignette();
}

function frame(now) {
  clock = now / 1000;
  drawScene();
  if (!shotMode) requestAnimationFrame(frame);
}

if (shotMode) {
  drawScene();
} else {
  requestAnimationFrame(frame);
}

export { state, onClick, tryLightLamp };
