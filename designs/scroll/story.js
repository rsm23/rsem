const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches,
  chapter = -1,
  time = 0,
  previous = 0,
  frame = 0,
  render;
const clamp = (x) => Math.min(1, Math.max(0, x));
const progress = () =>
  4 *
  clamp(
    scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight),
  );
function jump(index) {
  window.scrollTo({
    top: ((document.documentElement.scrollHeight - innerHeight) * index) / 4,
    behavior: paused ? "instant" : "smooth",
  });
}
const stops = ["Intro", ...projects.map((p) => p.name)];
$("#stops").innerHTML = stops
  .map((s, i) => `<button aria-label="${s}"><span>${s}</span></button>`)
  .join("");
Array.from($("#stops").children).forEach(
  (el, i) => (el.onclick = () => jump(i)),
);
$("#begin").onclick = () => jump(1);
$("#next").onclick = () => jump((chapter + 1) % 5);
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const direction = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowDown: 1,
    ArrowUp: -1,
    PageDown: 1,
    PageUp: -1,
  }[e.key];
  if (direction) {
    e.preventDefault();
    jump(Math.max(0, Math.min(4, chapter + direction)));
  }
});
function refresh() {
  if (!frame && !document.hidden && !dialog.open)
    frame = requestAnimationFrame(update);
}
function motion(stop) {
  paused = stop;
  $("#pause").textContent = paused ? "Play motion" : "Pause motion";
  refresh();
}
$("#pause").onclick = () => motion(!paused);
reduced.onchange = (e) => motion(e.matches);
function update(now) {
  frame = 0;
  if (dialog.open || document.hidden) return;
  if (previous && !paused) time += Math.min(0.06, (now - previous) / 1000);
  previous = now;
  const p = progress(),
    index = Math.round(p);
  if (chapter !== index) {
    chapter = index;
    $("#cover").hidden = index > 0;
    $("#chapter").hidden = !index;
    if (index) {
      const item = projects[index - 1];
      $("#chapter h2").textContent = item.name;
      $("#type").textContent = item.type;
      $("#chapter p").textContent = item.description;
      $("[data-project]").dataset.project = index - 1;
    }
    Array.from($("#stops").children).forEach((el, i) =>
      el.setAttribute("aria-current", i === index),
    );
    $("#next").textContent = index === 4 ? "Top ↑" : "Next ↓";
  }
  const f = p - Math.floor(p);
  $(".copy").style.opacity = paused
    ? 1
    : 1 - 0.3 * Math.pow(Math.sin(f * Math.PI), 10);
  const reading = document.body.classList.contains("tide")
    ? Math.round(p * 250) + " m"
    : document.body.classList.contains("drive")
      ? (p * 2.5).toFixed(1) + " km"
      : index + " / 4";
  if ($("output").textContent !== reading) $("output").textContent = reading;
  if (render) {
    render(paused ? index : p, time);
    if (!paused) refresh();
  }
}
motion(paused);
window.addEventListener("scroll", refresh, { passive: true });
window.addEventListener("resize", refresh);
document.addEventListener("visibilitychange", refresh);
dialog.addEventListener("close", refresh);

function journey(build) {
  const canvas = $("canvas");
  function still() {
    render = null;
    canvas.hidden = true;
    $("#pause").hidden = true;
    document.querySelector("main").style.backgroundImage =
      "url(scroll/" + document.body.className + ".webp)";
    document.querySelector("main").style.backgroundSize = "cover";
    document.querySelector("main").style.backgroundPosition = "center";
    document.querySelector("main").classList.add("poster");
    motion(true);
  }
  if (!window.THREE || !canvas.getContext("webgl2", { antialias: true }))
    return still();
  const T = THREE,
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.05, 160);
  const materials = new Map();
  function mat(color) {
    if (typeof color !== "string") return color;
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    return materials.get(color);
  }
  function place(parent, o, x = 0, y = 0, z = 0) {
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function group(parent, ...pos) {
    return place(parent, new T.Group(), ...pos);
  }
  function mesh(parent, g, color, ...pos) {
    return place(parent, new T.Mesh(g, mat(color)), ...pos);
  }
  function box(parent, c, x, y, z, w, h, d, r = 0) {
    return mesh(
      parent,
      r ? new T.RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  const flat = (color) => new T.MeshBasicMaterial({ color });
  function sky(fragment, uniforms) {
    const m = new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: "varying vec2 v;" + fragment,
    });
    const plane = mesh(scene, new T.PlaneGeometry(2, 2), m);
    plane.frustumCulled = false;
    plane.renderOrder = -100;
  }
  const draw = build({
    T,
    scene,
    camera,
    renderer,
    place,
    group,
    mesh,
    box,
    flat,
    sky,
  });
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(1.6, devicePixelRatio, 1900 / Math.max(w, h)),
    );
    renderer.setSize(w, h, false);
    refresh();
  }
  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", still);
  render = (p, t) => {
    draw(
      p,
      t,
      matchMedia("(max-aspect-ratio: 1/1),(max-width:700px)").matches &&
        !(innerHeight <= 550 && innerWidth > innerHeight),
    );
    renderer.render(scene, camera);
  };
  refresh();
}
