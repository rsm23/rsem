const shapes = [
  Array.from(
    { length: 10 },
    (_, i) =>
      `<circle cx="${90 + 51 * Math.cos(i * 0.628)}" cy="${90 + 51 * Math.sin(i * 0.628)}" r="31"/>`,
  ).join("") + '<circle cx="90" cy="90" r="59"/>',
  '<ellipse cx="90" cy="90" rx="85" ry="70"/>',
  '<path d="M90 5 107 34 139 16 141 49 175 51 157 83 178 107 150 120 154 153 121 148 105 177 82 154 53 173 45 144 11 140 25 109 2 88 26 69 14 38 49 39 61 9 78 31Z"/>',
  '<rect x="11" y="13" width="158" height="154" rx="34"/>',
];
const artwork = [
  '<ellipse cx="72" cy="66" rx="5" ry="14"/><ellipse cx="108" cy="66" rx="5" ry="14"/><path d="M55 86Q90 126 125 86" fill="none"/>',
  '<path d="M25 79Q90 4 155 79Q90 147 25 79" fill="white"/><circle cx="90" cy="78" r="30"/><circle cx="101" cy="69" r="8" fill="white" stroke="none"/>',
  '<path d="M75 48 123 79 75 107Z" stroke-linejoin="round" stroke-width="9"/>',
  '<path d="M65 48 32 78 65 104M115 48 148 78 115 104M101 40 79 111" stroke-width="10" fill="none"/>',
];
const area = document.querySelector("#board"),
  layer = document.querySelector(".stickers");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ink = "#24141e";
layer.innerHTML = projects
  .map((p, i) => {
    const shape = shapes[i];
    return `<button data-project="${i}" aria-label="${p.name}"><svg viewBox="0 0 180 180" aria-hidden="true">
 <g stroke-linejoin="round" fill="${["#ffff57", "#62daff", "#ff602c", "#ad88ff"][i]}">
 <g stroke="white" stroke-width="16">${shape}</g><g stroke="${ink}" stroke-width="5">${shape}</g>${shape}</g>
 <g fill="${ink}" stroke="${ink}" stroke-width="5" stroke-linecap="round">${artwork[i]}</g>
 <text x="90" y="134" text-anchor="middle">${p.name}</text></svg></button>`;
  })
  .join("");
const items = Array.from(layer.children, (el) => ({ el }));
let frame,
  active,
  layout = 0,
  w,
  h,
  size;
function draw(o) {
  o.el.style.transform = `translate(${o.x - size / 2}px,${o.y - size / 2}px) rotate(${o.angle}deg)`;
}
function arrange() {
  cancelAnimationFrame(frame);
  frame = null;
  active = null;
  w = area.clientWidth;
  h = area.clientHeight;
  size = items[0].el.offsetWidth;
  const anchors =
    w > 700
      ? [
          [0.11, 0.22, -17],
          [0.37, 0.79, 13],
          [0.66, 0.22, 14],
          [0.88, 0.75, -15],
        ]
      : [
          [0.22, 0.19, -14],
          [0.74, 0.22, 13],
          [0.26, 0.79, 12],
          [0.78, 0.76, -13],
        ];
  items.forEach((o, i) => {
    const [x, y, angle] = anchors[(i + layout) % 4];
    Object.assign(o, {
      x: Math.min(w - size * 0.56, Math.max(size * 0.56, w * x)),
      y: Math.min(h - size * 0.56, Math.max(size * 0.56, h * y)),
      angle,
      vx: 0,
      vy: 0,
    });
    draw(o);
  });
}
new ResizeObserver(arrange).observe(area);
document.querySelector("#mix").onclick = () => {
  const before = items.map((o) => o.el.style.transform);
  layout++;
  arrange();
  if (!reduce.matches)
    items.forEach((o, i) =>
      o.el.animate(
        [{ transform: before[i] }, { transform: o.el.style.transform }],
        { duration: 480, easing: "cubic-bezier(.3,.9,.4,1.15)" },
      ),
    );
};
function move() {
  frame = null;
  let moving = false;
  for (const o of items) {
    if (o === active) continue;
    o.x += o.vx;
    o.y += o.vy;
    o.angle = Math.max(-28, Math.min(28, o.angle + o.vx * 0.12));
    o.vx *= 0.952;
    o.vy *= 0.952;
  }
  // Resolve pair overlaps, keeping the grabbed sticker under the pointer.
  items.forEach((a, i) =>
    items.slice(i + 1).forEach((b) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d >= size || !d) return;
      const nx = dx / d,
        ny = dy / d,
        shift = (size - d) / (active === a || active === b ? 1 : 2);
      const impulse =
        Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.8;
      for (const [o, sign] of [
        [a, -1],
        [b, 1],
      ]) {
        if (o === active) continue;
        o.x += nx * shift * sign;
        o.y += ny * shift * sign;
        o.vx += nx * impulse * sign;
        o.vy += ny * impulse * sign;
      }
    }),
  );
  for (const o of items) {
    if (o === active) continue;
    for (const [axis, max] of [
      ["x", w],
      ["y", h],
    ]) {
      const pos = Math.max(size / 2, Math.min(max - size / 2, o[axis]));
      if (o[axis] !== pos) {
        o[axis] = pos;
        o["v" + axis] *= -0.76;
      }
    }
    if (Math.hypot(o.vx, o.vy) > 0.2) moving = true;
    else o.vx = o.vy = 0;
    draw(o);
  }
  if (moving) frame = requestAnimationFrame(move);
}
for (const o of items) {
  const el = o.el;
  let start,
    dragged = false;
  el.onpointerdown = (e) => {
    if (active || e.button !== 0) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.setPointerCapture(e.pointerId);
    active = o;
    dragged = false;
    el.style.zIndex = 2;
    start = { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, t: e.timeStamp };
    o.vx = o.vy = 0;
  };
  el.onpointermove = (e) => {
    if (active !== o || !el.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true;
    const x = Math.max(size / 2, Math.min(w - size / 2, start.ox + dx)),
      y = Math.max(size / 2, Math.min(h - size / 2, start.oy + dy));
    const speed = 16 / Math.max(8, e.timeStamp - start.t);
    o.vx = Math.max(-36, Math.min(36, (x - o.x) * speed));
    o.vy = Math.max(-36, Math.min(36, (y - o.y) * speed));
    o.x = x;
    o.y = y;
    start.t = e.timeStamp;
    draw(o);
  };
  el.onlostpointercapture = (e) => {
    if (active !== o) return;
    active = null;
    el.style.zIndex = "";
    if (reduce.matches || e.timeStamp - start.t > 100) o.vx = o.vy = 0;
    if (dragged && !frame) frame = requestAnimationFrame(move);
  };
  el.onclick = (e) => {
    if (dragged && e.detail) e.stopPropagation();
  };
}
