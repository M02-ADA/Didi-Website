const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;

      observer.unobserve(target);
      if (!reducedMotion.matches) target.classList.add("is-entering");
    }
  }, { rootMargin: "0px 0px -16px 0px" });

  for (const section of document.querySelectorAll("[data-reveal]")) {
    observer.observe(section);
  }
}
