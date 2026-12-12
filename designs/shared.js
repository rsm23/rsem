const projects = [
  [
    "MacScope",
    "macscope-overview.png",
    "Native macOS monitor",
    "I built MacScope to track CPU, memory and power use on Apple silicon and see which processes are responsible.",
    "SwiftUI, AppKit",
  ],
  [
    "Sendry",
    "sendry.jpg",
    "Messaging platform",
    "Sendry puts email, SMS and WhatsApp conversations in one self-hosted inbox so a team can follow up across channels.",
    "React, Node.js, PostgreSQL",
  ],
  [
    "GPlayer",
    "gplayer.jpg",
    "Streaming gateway",
    "GPlayer turns media links and streaming playlists into players you can embed on your own site.",
    "Fastify, TypeScript",
  ],
  [
    "Haired",
    "haired.jpg",
    "Pair programming assistant",
    "I made Haired for coding sessions on Mac and Windows. Choose an AI provider and share just the context you need help with.",
    "Electron, React, TypeScript",
  ],
].map(([name, file, type, description, stack]) => ({
  name,
  type,
  description,
  stack,
  image: new URL("../assets/projects/" + file, document.currentScript.src).href,
  url: "https://" + name.toLowerCase() + ".seifelmoulouk.com/",
  source: "https://github.com/rsm23/" + name.toLowerCase(),
}));

const contact = `<a href="mailto:rahmani@seifelmoulouk.com">Email me</a>
<a href="https://github.com/rsm23">GitHub</a>
<a href="https://www.linkedin.com/in/rahmani-seif-el-moulouk-03234758/">LinkedIn</a>
<a href="../cv.pdf">View CV</a>`;
const about = `<p>I’ve spent over ten years building software for the web. I started in e-commerce and SaaS, then led full-stack development at Veectoria from 2019 to August 2026.</p>
<p>Most days I work with TypeScript, Node.js and React. For MacScope I switched to Swift so I could work directly with macOS.</p>`;
function detail(p) {
  return `<img src="${p.image}" alt="${p.name} interface"><h2>${p.name}</h2>
  <p>${p.description}</p><small>${p.stack}</small>
  <nav><a href="${p.url}">Visit project ↗</a><a href="${p.source}">Source code ↗</a></nav>`;
}
const dialog = document.querySelector("dialog");
if (dialog) {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-project]");
    if (trigger) {
      dialog.querySelector("article").innerHTML = detail(
        projects[trigger.dataset.project],
      );
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    if (event.target === dialog || event.target.closest("[data-close]"))
      dialog.close();
  });
}
