const dialog = document.querySelector("#clip-dialog");

if (typeof dialog?.showModal === "function") {
  const player = dialog.querySelector("video");
  const title = dialog.querySelector("#clip-title");
  const description = dialog.querySelector("#clip-description");
  const status = dialog.querySelector("#clip-status");
  const direct = dialog.querySelector("#clip-direct");
  let activeClip;

  function clearLoading(clip) {
    clearTimeout(clip.loadingTimer);
    clip.loadingTimer = undefined;
    if (clip.failed) return;

    status.hidden = true;
    status.textContent = "";
  }

  function queueLoading(clip) {
    if (!clip || clip.failed || clip.loadingTimer || !status.hidden) return;

    clip.loadingTimer = setTimeout(() => {
      clip.loadingTimer = undefined;
      if (activeClip !== clip || !dialog.open || player.paused || player.readyState >= 3) return;

      status.hidden = false;
      status.textContent = "Loading video…";
    }, 800);
  }

  function showPlaybackError(clip) {
    if (!clip || activeClip !== clip || !dialog.open) return;

    clip.failed = true;
    clearLoading(clip);
    status.hidden = false;
    status.textContent = "This video couldn’t play here. Try opening the video file.";
    direct.hidden = false;
  }

  for (const link of document.querySelectorAll("a[data-clip-title]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      if (activeClip) clearLoading(activeClip);
      const clip = { link, failed: false, loadingTimer: undefined };
      activeClip = clip;
      title.textContent = link.dataset.clipTitle;
      description.textContent = link.dataset.clipDescription;
      status.hidden = true;
      status.textContent = "";
      direct.hidden = true;
      direct.href = link.href;
      player.poster = link.dataset.clipPoster;
      player.src = link.href;
      dialog.showModal();
      queueLoading(clip);

      player.play().catch((error) => {
        if (activeClip !== clip || !dialog.open) return;
        if (error.name === "NotAllowedError" || error.name === "AbortError") {
          // The native Play control remains available if playback was blocked or interrupted.
          clearLoading(clip);
          return;
        }
        showPlaybackError(clip);
      });
    });
  }

  player.addEventListener("waiting", () => {
    if (dialog.open) queueLoading(activeClip);
  });

  for (const event of ["playing", "pause", "ended"]) {
    player.addEventListener(event, () => {
      if (activeClip) clearLoading(activeClip);
    });
  }

  player.addEventListener("error", () => {
    if (player.error) showPlaybackError(activeClip);
  });

  dialog.addEventListener("close", () => {
    if (dialog.open || !activeClip) return;

    const clip = activeClip;
    activeClip = undefined;
    clearLoading(clip);
    player.pause();
    player.removeAttribute("src");
    player.removeAttribute("poster");
    player.load();
    clip.link.focus({ preventScroll: true });
  });
}
