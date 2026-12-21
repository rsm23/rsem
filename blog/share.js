for (const share of document.querySelectorAll(".blog-share")) {
  const { shareTitle: title, shareUrl: url } = share.dataset;
  const nativeButton = share.querySelector("[data-native-share]");
  const copyButton = share.querySelector("[data-copy-link]");
  const status = share.querySelector("[data-share-status]");
  const linkField = share.querySelector("[data-share-link]");

  if (typeof navigator.share === "function") {
    nativeButton.hidden = false;
    nativeButton.addEventListener("click", async () => {
      status.textContent = "";
      try {
        await navigator.share({ title, url });
      } catch (error) {
        if (error.name !== "AbortError") {
          status.textContent = "Choose a social network or copy the link to share.";
        }
      }
    });
  }

  copyButton.hidden = false;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      linkField.hidden = true;
      status.textContent = "Link copied.";
    } catch {
      linkField.hidden = false;
      status.textContent = "Copy the selected link.";
      linkField.focus();
      linkField.select();
    }
  });
}
