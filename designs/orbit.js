const worlds = [
  [
    13,
    48,
    23,
    32,
    8,
    -23,
    "#fdb67355",
    "repeating-linear-gradient(#ed9c61,#ffd89a 12%,#d27556 17%,#ffe4b2 24%)",
  ],
  [
    39,
    23,
    74,
    19,
    5,
    20,
    "#53e4ff66",
    "radial-gradient(ellipse at 24% 72%,#95f2d8,transparent 40%),linear-gradient(115deg,#c1fff8,#44b6da 38%,#4449a6 70%)",
  ],
  [
    64,
    65,
    31,
    83,
    6,
    9,
    "#ff815966",
    "linear-gradient(145deg,#fff1ad,#ff9d67 48%,#dd4b61)",
  ],
  [
    87,
    30,
    78,
    67,
    9,
    38,
    "#b377ff55",
    "repeating-linear-gradient(#9b91f3,#e7bafb 20%,#8665d8 26%,#b5baff 33%)",
  ],
];
const sky = document.querySelector(".sky");
sky.innerHTML = worlds
  .map(
    ([x, y, mx, my, size, tilt, halo, surface], i) =>
      `<button data-project="${i}" style="--x:${x}%;--y:${y}%;--mobile-x:${mx}%;--mobile-y:${my}%;--size:${size}vw;--tilt:${tilt}deg;--halo:${halo};--surface:${surface}"><span class="planet"></span>${projects[i].name}</button>`,
  )
  .join("");
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
const visited = new Set(),
  map = document.querySelector("#map");
function paint() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  let seed = 68;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dusk = ctx.createLinearGradient(0, 0, 0, h);
  ["#050a20", "#101d47", "#393473", "#a45591", "#ffab7b"].forEach((color, i) =>
    dusk.addColorStop([0, 0.36, 0.61, 0.77, 0.89][i], color),
  );
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, w, h);
  // Dust follows a diagonal band with a narrow, brighter core.
  for (let i = 0; i < 7200; i++) {
    const x = random() * w,
      y =
        i < 1500
          ? random() * h
          : h *
            (0.74 -
              (0.65 * x) / w +
              (random() + random() + random() - 1.5) * 0.24);
    ctx.fillStyle =
      "rgba(245,233,255," +
      (i < 1500 ? random() * 0.84 : random() * 0.26) +
      ")";
    const r = random() ** 5 * 1.6 + 0.32;
    ctx.fillRect(x, y, r, r);
    if (i < 38) {
      ctx.fillRect(x - 3, y, 7, 0.7);
      ctx.fillRect(x, y - 3, 0.7, 7);
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    ctx.fillStyle = ["#573f72", "#372955", "#1d1b3d", "#080d22"][layer];
    let noise = 0;
    for (let x = 0; x < w; x++) {
      noise = noise * 0.96 + random() * 2 - 1;
      const u = x / w;
      const y =
        h *
          (0.84 +
            layer * 0.045 -
            0.085 * Math.abs(u - 0.5) * 2 +
            0.032 * Math.sin(u * 14 + layer * 7) +
            0.012 * Math.sin(u * 41 + layer) +
            0.006 * Math.sin(u * 102)) +
        noise;
      ctx.fillRect(x, y, 1, h - y);
      if (layer >= 2 && random() < 0.18) {
        const height = random() ** 3 * (layer === 3 ? 55 : 30) + 4;
        for (let j = 0; j < height; j += 2) {
          const radius = j * (0.08 + random() * 0.13);
          ctx.fillRect(x - radius, y - height + j, radius * 2, 3);
        }
      }
    }
  }
  if (map.getAttribute("aria-pressed") === "true") {
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = "#fffc";
    ctx.beginPath();
    const origin = canvas.getBoundingClientRect();
    document.querySelectorAll(".planet").forEach((el) => {
      const r = el.getBoundingClientRect();
      ctx.lineTo(
        r.left - origin.left + r.width / 2,
        r.top - origin.top + r.height / 2,
      );
    });
    ctx.closePath();
    ctx.stroke();
  }
}
map.onclick = () => {
  const enabled = map.getAttribute("aria-pressed") !== "true";
  map.setAttribute("aria-pressed", enabled);
  map.textContent = enabled ? "✧ Hide constellation" : "✧ Trace constellation";
  paint();
};
function count() {
  document.querySelector(".log span").textContent =
    visited.size + " of 4 explored";
}
sky.onclick = (e) => {
  const target = e.target.closest("button");
  if (target) {
    visited.add(target.dataset.project);
    count();
  }
};
count();
new ResizeObserver(paint).observe(document.body);
