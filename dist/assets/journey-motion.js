(() => {
  const journey = document.querySelector("[data-journey]");
  if (!journey || !("IntersectionObserver" in window) || !("requestAnimationFrame" in window)) return;

  const track = journey.querySelector(".journey-track");
  const frame = journey.querySelector(".journey-frame");
  const stage = frame?.querySelector(".journey-stage");
  const chapters = journey.querySelectorAll("[data-journey-chapter]");
  const markers = stage?.querySelectorAll("[data-journey-marker]") ?? [];
  if (!track || !frame || !stage || chapters.length !== 3) return;

  const immersiveMedia = window.matchMedia(
    "(min-width: 54rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)",
  );
  const sceneProperties = [
    "--scene-mansion-opacity", "--scene-corridor-opacity", "--scene-vault-opacity",
    "--scene-mansion-scale", "--scene-corridor-scale", "--scene-vault-scale",
    "--journey-progress", "--corridor-phase", "--vault-phase",
  ];

  let enabled = false;
  let nearTrack = false;
  let pendingFrame;
  let geometry;
  let lastProgress;

  function clamp(value, min = 0, max = 1) {
    return Math.min(max, Math.max(min, value));
  }

  function smoothFade(progress, start, end) {
    const portion = clamp((progress - start) / (end - start));
    return portion * portion * (3 - 2 * portion);
  }

  function measure(trackTop) {
    const frameHeight = frame.offsetHeight;
    const height = Math.max(0, track.offsetHeight - frameHeight);
    const top = Number.parseFloat(window.getComputedStyle(frame).top) || 0;
    const middleCard = chapters[1].getBoundingClientRect();
    const middleCenter = middleCard.top - trackTop + middleCard.height / 2;
    const middle = height > 0 ? clamp((middleCenter - frameHeight / 2) / height, 0.3, 0.7) : 0.5;
    return { height, top, middle };
  }

  function render(trackTop = track.getBoundingClientRect().top) {
    if (!geometry) {
      geometry = measure(trackTop);
      lastProgress = undefined;
    }
    const { height, top, middle } = geometry;
    const progress = height > 0 ? clamp((top - trackTop) / height) : 0;
    const progressKey = progress.toFixed(4);
    if (lastProgress === progressKey) return;
    lastProgress = progressKey;

    const sceneProgress = progress < middle
      ? progress / middle
      : 1 + (progress - middle) / (1 - middle);
    const corridorIn = smoothFade(sceneProgress, 0.28, 0.72);
    const vaultIn = smoothFade(sceneProgress, 1.28, 1.72);
    const corridorPhase = clamp((sceneProgress - 0.28) / 1.44);
    const vaultPhase = clamp((sceneProgress - 1.28) / 0.72);
    const scene = sceneProgress < 0.5 ? "mansion" : sceneProgress < 1.5 ? "corridor" : "vault";

    if (stage.dataset.scene !== scene) {
      stage.dataset.scene = scene;
      for (const marker of markers) {
        if (marker.dataset.journeyMarker === scene) {
          marker.setAttribute("aria-current", "location");
        } else {
          marker.removeAttribute("aria-current");
        }
      }
    }
    stage.style.setProperty("--scene-mansion-opacity", (1 - corridorIn).toFixed(4));
    stage.style.setProperty("--scene-corridor-opacity", (corridorIn - vaultIn).toFixed(4));
    stage.style.setProperty("--scene-vault-opacity", vaultIn.toFixed(4));
    stage.style.setProperty("--scene-mansion-scale", (1 + 0.19 * clamp(sceneProgress / 0.72)).toFixed(4));
    stage.style.setProperty("--scene-corridor-scale", (1 + 0.24 * corridorPhase).toFixed(4));
    stage.style.setProperty("--scene-vault-scale", (1 + 0.12 * vaultPhase).toFixed(4));
    stage.style.setProperty("--journey-progress", progressKey);
    stage.style.setProperty("--corridor-phase", corridorPhase.toFixed(4));
    stage.style.setProperty("--vault-phase", vaultPhase.toFixed(4));
  }

  function scheduleRender() {
    if (!enabled || !nearTrack || pendingFrame !== undefined) return;

    pendingFrame = window.requestAnimationFrame(() => {
      pendingFrame = undefined;
      if (enabled && nearTrack && immersiveMedia.matches) render();
    });
  }

  function stopRendering() {
    window.removeEventListener("scroll", scheduleRender);
    nearTrack = false;
    if (pendingFrame !== undefined) {
      window.cancelAnimationFrame(pendingFrame);
      pendingFrame = undefined;
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!enabled || !immersiveMedia.matches || !entry) return;

    if (entry.isIntersecting) {
      if (!nearTrack) window.addEventListener("scroll", scheduleRender, { passive: true });
      nearTrack = true;
      scheduleRender();
    } else {
      stopRendering();
      render();
    }
  }, { rootMargin: "160px 0px" });

  function updateMode() {
    if (immersiveMedia.matches === enabled) return;

    enabled = immersiveMedia.matches;
    journey.classList.toggle("is-immersive", enabled);
    geometry = undefined;

    if (enabled) {
      render();
      observer.observe(track);
    } else {
      observer.disconnect();
      observer.takeRecords();
      stopRendering();
      for (const property of sceneProperties) stage.style.removeProperty(property);
      delete stage.dataset.scene;
    }
  }

  function updateGeometry() {
    geometry = undefined;
    scheduleRender();
  }

  immersiveMedia.addEventListener("change", updateMode);
  window.addEventListener("resize", updateGeometry, { passive: true });
  window.addEventListener("pageshow", () => {
    updateMode();
    if (!enabled || !immersiveMedia.matches) return;

    geometry = undefined;
    if (nearTrack) scheduleRender();
    else render();
  });
  updateMode();
})();
