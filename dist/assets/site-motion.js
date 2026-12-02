const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const readingProgress = document.querySelector("[data-scroll-progress]");
const revealTargets = document.querySelectorAll("[data-reveal]");

function clearEntranceAnimations() {
  for (const target of revealTargets) {
    target.classList.remove("is-entering");
  }
}

if ("IntersectionObserver" in window) {
  const firstObservation = new WeakSet(revealTargets);
  const revealObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const isInitialObservation = firstObservation.delete(target);
      if (!isIntersecting) continue;

      revealObserver.unobserve(target);
      if (!isInitialObservation && !motionPreference.matches) {
        target.classList.add("is-entering");
      }
    }
  }, { rootMargin: "0px 0px -24px 0px" });

  for (const target of revealTargets) {
    revealObserver.observe(target);
  }

  window.addEventListener("pagehide", clearEntranceAnimations);
}

let progressFrame;
function scheduleProgressUpdate() {
  if (!readingProgress || motionPreference.matches || progressFrame !== undefined) return;

  progressFrame = requestAnimationFrame(() => {
    progressFrame = undefined;
    if (motionPreference.matches) return;

    const scroller = document.scrollingElement ?? document.documentElement;
    const total = scroller.scrollHeight - scroller.clientHeight;
    const progress = total > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / total)) : 0;
    readingProgress.style.transform = `scaleX(${progress})`;
  });
}

if (readingProgress) {
  window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
  window.addEventListener("resize", scheduleProgressUpdate);
  window.addEventListener("pageshow", scheduleProgressUpdate);
  scheduleProgressUpdate();
}

motionPreference.addEventListener("change", () => {
  if (motionPreference.matches) {
    clearEntranceAnimations();
    if (readingProgress) readingProgress.style.transform = "scaleX(0)";
  } else {
    scheduleProgressUpdate();
  }
});
