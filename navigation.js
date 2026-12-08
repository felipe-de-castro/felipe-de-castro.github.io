const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollingElement = document.scrollingElement;
let frameId = 0;

function cancelScroll() {
  cancelAnimationFrame(frameId);
  frameId = 0;
}

function scrollToSection(section, onArrival) {
  cancelScroll();

  const start = window.scrollY;
  const padding = parseFloat(getComputedStyle(scrollingElement).scrollPaddingTop) || 0;
  const offset = start + section.getBoundingClientRect().top - padding;
  const end = Math.max(0, Math.min(offset, scrollingElement.scrollHeight - window.innerHeight));
  const distance = end - start;
  if (Math.abs(distance) < 1) {
    onArrival?.();
    return;
  }

  const duration = Math.min(600, 320 + Math.abs(distance) * 0.1);
  let startedAt;

  function advance(now) {
    startedAt ??= now;
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - (1 - progress) ** 3;
    window.scrollTo({ top: start + distance * eased, behavior: "instant" });
    if (progress < 1) {
      frameId = requestAnimationFrame(advance);
    } else {
      frameId = 0;
      onArrival?.();
    }
  }

  frameId = requestAnimationFrame(advance);
}

function updateAnchor(hash) {
  if (location.hash === hash) return;

  try {
    history.pushState(null, "", hash);
  } catch {
    // Some local previews restrict History API calls. Let the scroll finish first.
    return () => {
      if (location.hash === hash) return;
      try {
        location.hash = hash;
      } catch {
        // The section is already visible even if the preview also blocks fragment changes.
      }
    };
  }
}

window.addEventListener("wheel", cancelScroll, { passive: true });
window.addEventListener("touchstart", cancelScroll, { passive: true });
window.addEventListener("popstate", cancelScroll);
reducedMotion.addEventListener("change", cancelScroll);

const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
window.addEventListener("keydown", (event) => {
  if (scrollKeys.has(event.key)) cancelScroll();
});

for (const link of document.querySelectorAll('a[href^="#"]:not(.skip)')) {
  const section = document.getElementById(link.hash.slice(1));
  if (!section) continue;

  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || reducedMotion.matches) {
      return;
    }

    event.preventDefault();
    const onArrival = updateAnchor(link.hash);

    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    scrollToSection(section, onArrival);
  });
}
