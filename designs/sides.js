const record = document.querySelector(".record");
const tracks = document.querySelector("#tracks");
const palette = [
  ["#ff5525", "#211914"],
  ["#ffacce", "#7a1339"],
  ["#193f33", "#ccfa75"],
  ["#533eb5", "#ffe6ab"],
];
const covers = [
  (i) =>
    `<ellipse cx="200" cy="145" rx="194" ry="${8 + i * 7}" transform="rotate(${i * 1.9 - 17} 200 145)"/>`,
  (i) =>
    `<path d="M0 ${10 + i * 8} Q100 ${265 + i * 5} 200 145 T400 ${10 + i * 8}"/>`,
  (i) => `<path d="M${20 + i * 9} 12 l185 133 -185 133Z"/>`,
  (i) =>
    `<circle cx="${200 + 77 * Math.sin((i * Math.PI) / 10)}" cy="${145 + 55 * Math.cos((i * Math.PI) / 10)}" r="83"/>`,
];
let current = 0;
tracks.innerHTML = projects
  .map(
    (p, i) =>
      `<button><small>${i < 2 ? "A" : "B"}${(i % 2) + 1}</small><b>${p.name}</b><span></span></button>`,
  )
  .join("");
function select(index) {
  current = (index + projects.length) % projects.length;
  const p = projects[current];
  record.dataset.project = current;
  record.setAttribute("aria-label", "View " + p.name);
  record.style.setProperty("--paper", palette[current][0]);
  record.style.setProperty("--ink", palette[current][1]);
  document.querySelector("#title").textContent = p.name;
  document.querySelector(".bottom b").textContent = p.type;
  document.querySelector("svg").innerHTML =
    `<g stroke="currentColor" fill="none" stroke-width="4">${Array.from({ length: 20 }, (_, i) => covers[current](i)).join("")}</g>`;
  document.querySelector(".open").textContent = "Open " + p.name + " ↑";
  Array.from(tracks.children).forEach((button, i) => {
    button.setAttribute("aria-pressed", i === current);
    button.lastElementChild.textContent = i === current ? "●" : "○";
  });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document
      .querySelector(".disc")
      .animate(
        [
          { transform: "translateX(-22%) rotate(-100deg)" },
          { transform: "none" },
        ],
        { duration: 500, easing: "ease-out" },
      );
  }
}
Array.from(tracks.children).forEach((b, i) => (b.onclick = () => select(i)));
document.querySelector(".open").onclick = () => record.click();
document.querySelector(".controls button:first-child").onclick = () =>
  select(current - 1);
document.querySelector(".controls button:last-child").onclick = () =>
  select(current + 1);
document.addEventListener("keydown", (e) => {
  if (!dialog.open && ["ArrowLeft", "ArrowRight"].includes(e.key))
    select(current + (e.key === "ArrowRight" ? 1 : -1));
});
select(0);
