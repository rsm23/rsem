const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x) => Math.min(1, Math.max(0, x));
const range = () =>
  Math.max(1, document.documentElement.scrollHeight - innerHeight);
const purple = $("#no-ads-purple");
const titles = [
  "Home",
  ...projects.map((p) => p.name),
  $("#purple-title").textContent,
];
const lastStop = titles.length - 1;
const progress = () => lastStop * clamp(scrollY / range());
let paused = reduced.matches,
  chapter = -1,
  time = 0,
  frame = 0,
  last = 0,
  position = progress(),
  render;
$("#stops").innerHTML = titles
  .map((name) => `<button aria-label="${name}"><span>${name}</span></button>`)
  .join("");
const shortcuts = ["", "F", "I", "S", "E", "P"];
const stops = Array.from($("#stops").children);
const copy = $(".copy");
const bar = $(".progress i");

function jump(index) {
  window.scrollTo({
    top: (range() * index) / lastStop,
    behavior: paused ? "instant" : "smooth",
  });
}
stops.forEach((element, i) => {
  element.onclick = () => jump(i);
  if (i) element.setAttribute("aria-keyshortcuts", shortcuts[i]);
});
$("#home").onclick = (e) => {
  e.preventDefault();
  jump(0);
};
$("#begin").onclick = () => jump(1);
$("#next").onclick = () => jump((chapter + 1) % titles.length);
function profile() {
  dialog
    .querySelector("article")
    .replaceChildren($("#profile").content.cloneNode(true));
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#bio").onclick = profile;
function followAnchor() {
  if (["#about", "#experience", "#craft", "#contact"].includes(location.hash))
    profile();
  if (location.hash === "#work") jump(1);
  if (location.hash === "#" + purple.id) {
    window.scrollTo({ top: range(), behavior: "instant" });
    position = lastStop;
    refresh();
  }
}
window.addEventListener("hashchange", followAnchor);
followAnchor();
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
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
    jump(Math.max(0, Math.min(lastStop, chapter + direction)));
  }
  const key = shortcuts.indexOf(e.key.toUpperCase()) - 1;
  if (key >= 0) jump(key + 1);
});
function refresh() {
  if (!frame && !document.hidden && !dialog.open)
    frame = requestAnimationFrame(update);
}
function motion(value) {
  paused = value;
  $("#motion").textContent = paused ? "Play motion" : "Pause motion";
  $("#motion").setAttribute("aria-pressed", String(paused));
  refresh();
}
$("#motion").onclick = () => motion(!paused);
reduced.onchange = (e) => motion(e.matches);
function show(index) {
  const direction = index - chapter;
  chapter = index;
  $("#intro").hidden = !!index;
  const isTV = index === lastStop;
  purple.hidden = !isTV;
  $("main").classList.toggle("purple", isTV);
  $("#project").hidden = !index || isTV;
  if (index && !isTV) {
    const p = projects[index - 1];
    $("#project h2").textContent = p.name;
    $("#project small").textContent = p.type;
    $("#project p").textContent = p.description;
    $("[data-project]").dataset.project = index - 1;
  }
  stops.forEach((el, i) => el.setAttribute("aria-current", i === index));
  $("#next").textContent = isTV ? "Top ↑" : "Next ↓";
  $("#counter").textContent = "0" + index + " / 0" + lastStop;
  if (!paused && last) {
    const el = isTV ? purple : index ? $("#project") : $("#intro");
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        {
          opacity: 0.32,
          transform: "translateY(" + Math.sign(direction) * 14 + "px)",
        },
        { opacity: 1, transform: "none" },
      ],
      { duration: 270, easing: "cubic-bezier(.22,.74,.19,1)" },
    );
  }
}
function update(now) {
  frame = 0;
  if (dialog.open || document.hidden) return;
  const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
  const target = progress();
  if (!paused) time += dt;
  // Preserve native scrolling and filter coarse mouse-wheel increments at any refresh rate.
  position =
    paused || !last || Math.abs(target - position) < 0.0005
      ? target
      : position + (target - position) * (1 - Math.exp(-dt * 17));
  const index = Math.round(position);
  if (index !== chapter) show(index);
  bar.style.transform = "scaleX(" + position / lastStop + ")";
  last = now;
  if (render) render(paused ? index : position, time, dt);
  if ((render && !paused) || position !== target) refresh();
}
const themeButton = $("#theme");
const themeRoot = document.documentElement;
function applyTheme(theme) {
  themeRoot.dataset.theme = theme;
  const label =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  themeButton.title = label;
  themeButton.setAttribute("aria-label", label);
  $('meta[name="theme-color"]').content = getComputedStyle(themeRoot)
    .getPropertyValue("--paper")
    .trim();
  refresh();
}
themeButton.onclick = () => {
  const theme = themeRoot.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try {
    localStorage.setItem("keystroke-theme", theme);
  } catch {
    // The switch still works for this page when storage is disabled.
  }
};
applyTheme(themeRoot.dataset.theme);
themeButton.hidden = false;
motion(paused);
window.addEventListener("scroll", refresh, { passive: true });
window.addEventListener("resize", refresh);
document.addEventListener("visibilitychange", refresh);
dialog.addEventListener("close", refresh);

function journey(build) {
  const canvas = $("canvas"),
    stage = $("#stage");
  function fallback() {
    render = null;
    canvas.hidden = true;
    stage.classList.remove("ready");
    $("#motion").hidden = true;
    motion(true);
    document.body.style.cursor = "";
  }
  if (
    !window.THREE ||
    !canvas.getContext("webgl2", { antialias: true, alpha: true })
  )
    return fallback();
  const T = THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    fallback();
    return;
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.05, 160);
  const materials = new Map();
  function place(parent, o, x = 0, y = 0, z = 0) {
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const group = (parent, ...pos) => place(parent, new T.Group(), ...pos);
  function mesh(parent, g, color, ...pos) {
    if (typeof color === "string") {
      if (!materials.has(color))
        materials.set(
          color,
          new T.MeshStandardMaterial({ color, roughness: 0.48 }),
        );
      color = materials.get(color);
    }
    return place(parent, new T.Mesh(g, color), ...pos);
  }
  function box(parent, color, x, y, z, w, h, d, r = 0) {
    return mesh(
      parent,
      r ? new T.RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      color,
      x,
      y,
      z,
    );
  }
  const input = {
    spacebar: titles[lastStop],
    x: 0,
    y: 0,
    hover: -1,
    down: -1,
    paused: false,
  };
  const draw = build({
    T,
    scene,
    camera,
    place,
    mesh,
    group,
    box,
    renderer,
    input,
  });
  // Do not raycast invisible label and contact geometry on every raw pointer sample.
  let pendingPointer;
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  function pick(e) {
    if (
      chapter === lastStop ||
      dialog.open ||
      e.target.closest("button,a,dialog")
    )
      return -1;
    pointer.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    ray.setFromCamera(pointer, camera);
    let obj = ray.intersectObjects(scene.children, true)[0]?.object;
    while (obj && obj.userData.key === undefined) obj = obj.parent;
    return obj?.userData.key ?? -1;
  }
  let start;
  function clear() {
    pendingPointer = null;
    input.x = input.y = 0;
    input.hover = input.down = -1;
    start = null;
    document.body.style.cursor = "";
    refresh();
  }
  window.addEventListener("pointermove", (e) => {
    if (!render || !e.isPrimary || e.pointerType === "touch" || dialog.open)
      return;
    input.x = (e.clientX / innerWidth) * 2 - 1;
    input.y = (e.clientY / innerHeight) * 2 - 1;
    pendingPointer = e;
    refresh();
  });
  window.addEventListener("pointerdown", (e) => {
    if (!render || !e.isPrimary || e.button !== 0 || dialog.open) return;
    input.down = pick(e);
    start = { x: e.clientX, y: e.clientY };
    refresh();
  });
  window.addEventListener("pointerup", (e) => {
    if (!e.isPrimary || !start) return;
    const key = input.down;
    input.down = -1;
    if (key >= 0 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9) {
      if (chapter === key + 1) $("[data-project]").click();
      else jump(key + 1);
    }
    start = null;
    refresh();
  });
  window.addEventListener("pointercancel", clear);
  document.addEventListener("pointerleave", clear);
  window.addEventListener("blur", clear);
  const portrait = matchMedia(
    "(max-aspect-ratio:1/1),(max-width:700px) and (min-height:551px)",
  );
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(2, devicePixelRatio, 2300 / Math.max(w, h)),
    );
    renderer.setSize(w, h, false);
    refresh();
  }
  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", fallback);
  render = (p, t, dt) => {
    if (pendingPointer) {
      input.hover = pick(pendingPointer);
      document.body.style.cursor = input.hover >= 0 ? "pointer" : "";
      pendingPointer = null;
    }
    input.paused = paused;
    input.dark = themeRoot.dataset.theme === "dark";
    draw(p, t, portrait.matches, dt);
    renderer.render(scene, camera);
    if (!stage.classList.contains("ready")) stage.classList.add("ready");
  };
  refresh();
}
