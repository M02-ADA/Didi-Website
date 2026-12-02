const dialog = document.querySelector("#clip-dialog");

if (typeof dialog?.showModal === "function") {
  const player = dialog.querySelector("video");
  const title = dialog.querySelector("#clip-title");
  const description = dialog.querySelector("#clip-description");
  let activeLink;

  for (const link of document.querySelectorAll("a[data-clip-title]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      activeLink = link;
      title.textContent = link.dataset.clipTitle;
      description.textContent = link.dataset.clipDescription;
      player.poster = link.dataset.clipPoster;
      player.src = link.href;
      dialog.showModal();
      player.play().catch(() => {
        // The native Play control remains available if the browser defers playback.
      });
    });
  }

  dialog.addEventListener("close", () => {
    if (dialog.open) return;

    player.pause();
    player.removeAttribute("src");
    player.removeAttribute("poster");
    player.load();
    activeLink?.focus({ preventScroll: true });
  });
}
