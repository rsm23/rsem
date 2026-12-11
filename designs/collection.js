document.querySelector("[data-about]").onclick = () => {
  dialog.querySelector("article").innerHTML =
    `<h2>Seif El Moulouk Rahmani</h2>${about}<nav>${contact}</nav>`;
  dialog.showModal();
  dialog.scrollTop = 0;
};
