/**
 * Shared scroll-snap carousel controller.
 *
 * One implementation for the portfolio card carousel and the editorial image
 * slideshows. Markup-driven via `data-snap-carousel` attributes, no framework,
 * no global state. Every instance manages its own listeners, observers and
 * optional autoplay timer.
 */

type DragState = {
  pointerId: number;
  startX: number;
  startScroll: number;
  startIndex: number;
  moved: boolean;
};

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initSnapCarousels(): void {
  const roots = document.querySelectorAll<HTMLElement>("[data-snap-carousel]");

  for (const root of roots) {
    if (root.dataset.snapReady === "true") continue;
    root.dataset.snapReady = "true";

    const track = root.querySelector<HTMLElement>("[data-track]");
    const template = root.querySelector<HTMLTemplateElement>("[data-template]");
    const previousButton = root.querySelector<HTMLButtonElement>("[data-prev]");
    const nextButton = root.querySelector<HTMLButtonElement>("[data-next]");
    const status = root.querySelector<HTMLElement>("[data-status]");
    const dots = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-dot]"));
    const progress = root.querySelector<HTMLElement>("[data-progress]");
    const endPlaceholder = track?.querySelector<HTMLElement>('[data-placeholder="end"]');
    const endSpacer = track?.lastElementChild;

    if (!track || !status || !endSpacer) continue;

    const insertBefore = endPlaceholder ?? endSpacer;
    const total = Math.max(1, Number(root.dataset.total) || 1);
    const initialIndex = Math.max(0, Math.min(Number(root.dataset.initial) || 0, total - 1));
    const batchSize = Math.max(1, Number(root.dataset.batch) || 1);
    const focusWheel = root.dataset.wheel === "focus";
    const enableWheel = focusWheel || root.dataset.wheel === "true";
    const enableDrag = root.dataset.drag === "true";
    const autoplayInterval = Number(root.dataset.autoplay) || 0;

    const slides = () => Array.from(track.querySelectorAll<HTMLElement>("[data-slide]"));

    let activeIndex = -1;
    let updatePending = false;
    let wheelLocked = false;
    let wheelUnlockTimer: number | undefined;
    let drag: DragState | null = null;
    let suppressClick = false;
    let suppressClickTimer: number | undefined;
    let autoplayTimer: number | undefined;
    let isVisible = autoplayInterval <= 0;
    let isHovered = false;
    let isFocused = false;

    const remainingCount = () =>
      template ? template.content.querySelectorAll("[data-slide]").length : 0;

    const syncEndPlaceholder = () => {
      if (!endPlaceholder) return;
      const hasMore = remainingCount() > 0;
      endPlaceholder.hidden = hasMore;
      endPlaceholder.classList.toggle("hidden", hasMore);
    };

    const appendNextBatch = () => {
      if (!template) return;

      const templateSlides = Array.from(template.content.querySelectorAll<HTMLElement>("[data-slide]"));
      const batch = templateSlides.slice(0, batchSize);
      if (batch.length === 0) return;

      const fragment = document.createDocumentFragment();
      for (const slide of batch) fragment.appendChild(slide);
      track.insertBefore(fragment, insertBefore);
      syncEndPlaceholder();
    };

    /** Preload the next batch while scrolling so no button is needed. */
    const maybeLoadMore = () => {
      if (remainingCount() === 0) return;
      if (activeIndex >= slides().length - 2) appendNextBatch();
    };

    const updateControls = () => {
      const currentSlides = slides();
      if (currentSlides.length === 0) return;

      const trackCenter = track.getBoundingClientRect().left + track.clientWidth / 2;
      const nextActiveIndex = currentSlides.reduce((closestIndex, slide, index) => {
        const slideCenter = slide.getBoundingClientRect().left + slide.clientWidth / 2;
        const closestCenter = currentSlides[closestIndex].getBoundingClientRect().left + currentSlides[closestIndex].clientWidth / 2;
        return Math.abs(slideCenter - trackCenter) < Math.abs(closestCenter - trackCenter)
          ? index
          : closestIndex;
      }, 0);

      if (previousButton) previousButton.disabled = nextActiveIndex === 0;
      if (nextButton) nextButton.disabled = nextActiveIndex === total - 1;

      if (activeIndex !== nextActiveIndex) {
        activeIndex = nextActiveIndex;
        status.textContent = `${activeIndex + 1} von ${total}`;
        dots.forEach((dot, index) => {
          const active = index === activeIndex;
          if (active) dot.setAttribute("aria-current", "true");
          else dot.removeAttribute("aria-current");
          dot.querySelector("[data-dot-fill]")?.classList.toggle("bg-primary", active);
          dot.querySelector("[data-dot-fill]")?.classList.toggle("bg-base-300", !active);
        });
        if (progress) progress.style.transform = `scaleX(${(activeIndex + 1) / total})`;
      }

      if (previousButton && previousButton.disabled && document.activeElement === previousButton) {
        track.focus({ preventScroll: true });
      }
      if (nextButton && nextButton.disabled && document.activeElement === nextButton) {
        track.focus({ preventScroll: true });
      }

      maybeLoadMore();
    };

    const scrollToSlide = (index: number, instant = false) => {
      let currentSlides = slides();
      while (index >= currentSlides.length && remainingCount() > 0) {
        appendNextBatch();
        currentSlides = slides();
      }

      const boundedIndex = Math.max(0, Math.min(index, total - 1));
      const slide = currentSlides[boundedIndex];
      if (!slide) return;

      const trackRect = track.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const left = track.scrollLeft + slideRect.left - trackRect.left - (track.clientWidth - slide.clientWidth) / 2;

      if (instant || reduceMotion()) {
        const previousBehavior = track.style.scrollBehavior;
        track.style.scrollBehavior = "auto";
        track.scrollTo({ left, behavior: "auto" });
        track.style.scrollBehavior = previousBehavior;
      } else {
        track.scrollTo({ left, behavior: "smooth" });
      }

      updateControls();
    };

    const stopAutoplay = () => {
      window.clearInterval(autoplayTimer);
      autoplayTimer = undefined;
    };

    const updateAutoplay = () => {
      stopAutoplay();
      if (autoplayInterval <= 0 || reduceMotion()) return;
      if (!isVisible || isHovered || isFocused || document.hidden || total < 2) return;
      autoplayTimer = window.setInterval(() => {
        scrollToSlide(activeIndex >= total - 1 ? 0 : activeIndex + 1);
      }, autoplayInterval);
    };

    for (const dot of dots) {
      dot.addEventListener("click", () => {
        scrollToSlide(Number(dot.dataset.dot) || 0);
        updateAutoplay();
      });
    }

    previousButton?.addEventListener("click", () => {
      scrollToSlide(activeIndex - 1);
      updateAutoplay();
    });
    nextButton?.addEventListener("click", () => {
      scrollToSlide(activeIndex + 1);
      updateAutoplay();
    });

    track.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      if (focusWheel && event.key === "Escape") {
        // Return focus to the activating button so keyboard users keep a
        // visible focus reference instead of losing it to <body>.
        const focusButton = root.querySelector<HTMLElement>("[data-focus-track]");
        if (focusButton) focusButton.focus();
        if (document.activeElement !== focusButton) track.blur();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        scrollToSlide(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        scrollToSlide(total - 1, true);
      }
      updateAutoplay();
    });

    if (autoplayInterval > 0) {
      root.addEventListener("mouseenter", () => { isHovered = true; updateAutoplay(); });
      root.addEventListener("mouseleave", () => { isHovered = false; updateAutoplay(); });
      root.addEventListener("focusin", () => { isFocused = true; updateAutoplay(); });
      root.addEventListener("focusout", () => { isFocused = false; updateAutoplay(); });
      document.addEventListener("visibilitychange", updateAutoplay);

      if ("IntersectionObserver" in window) {
        const visibilityObserver = new IntersectionObserver((entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          updateAutoplay();
        }, { threshold: 0.25 });
        visibilityObserver.observe(root);
      }
    }

    if (enableWheel) {
      // Clicking an image opens PhotoSwipe, so provide a separate focus target.
      root.querySelector("[data-focus-track]")?.addEventListener("click", () => track.focus());

      // Allow sustained vertical scrolling through slideshows. Other gestures
      // still wait for a pause so trackpad momentum doesn't skip cards.
      const unlockWheelLater = (delay: number) => {
        window.clearTimeout(wheelUnlockTimer);
        wheelUnlockTimer = window.setTimeout(() => { wheelLocked = false; }, delay);
      };

      root.addEventListener("wheel", (event) => {
        if (event.ctrlKey || event.metaKey) return;

        const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
        if (focusWheel && (document.activeElement !== track || horizontal || event.shiftKey)) return;
        const delta = horizontal ? event.deltaX : event.deltaY;
        if (delta === 0) return;

        const direction = delta > 0 ? 1 : -1;
        const targetIndex = activeIndex + direction;
        if (targetIndex < 0 || targetIndex >= total) return;

        event.preventDefault();
        if (wheelLocked) {
          if (!focusWheel) unlockWheelLater(240);
          return;
        }

        wheelLocked = true;
        scrollToSlide(targetIndex);
        unlockWheelLater(focusWheel ? 450 : 240);
      }, { passive: false });
    }

    if (enableDrag) {
      // Mouse/pen drag moves the track with the pointer and snaps to the
      // previous/next card on release; touch keeps native panning.
      track.addEventListener("dragstart", (event) => event.preventDefault());

      const resetDrag = () => {
        track.style.scrollSnapType = "";
        track.style.scrollBehavior = "";
        track.classList.remove("select-none");
      };

      const finishDrag = (event: PointerEvent, cancelled = false) => {
        if (drag?.pointerId !== event.pointerId) return;

        const current = drag;
        drag = null;
        if (!current.moved) return;

        resetDrag();
        suppressClick = true;
        window.clearTimeout(suppressClickTimer);
        suppressClickTimer = window.setTimeout(() => { suppressClick = false; }, 250);

        const delta = event.clientX - current.startX;
        const threshold = Math.max(36, track.clientWidth * 0.1);
        let targetIndex = current.startIndex;
        if (!cancelled && delta <= -threshold) targetIndex = current.startIndex + 1;
        else if (!cancelled && delta >= threshold) targetIndex = current.startIndex - 1;

        scrollToSlide(targetIndex);
      };

      track.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch" || event.button !== 0) return;
        if (event.target instanceof Element && event.target.closest("button")) return;

        drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startScroll: track.scrollLeft,
          startIndex: Math.max(0, activeIndex),
          moved: false
        };
        suppressClick = false;
      });

      window.addEventListener("pointermove", (event) => {
        if (drag?.pointerId !== event.pointerId) return;

        const delta = event.clientX - drag.startX;
        if (!drag.moved) {
          if (Math.abs(delta) < 6) return;
          drag.moved = true;
          track.style.scrollSnapType = "none";
          track.style.scrollBehavior = "auto";
          track.classList.add("select-none");
        }

        event.preventDefault();
        track.scrollLeft = drag.startScroll - delta;
      }, { passive: false });

      window.addEventListener("pointerup", (event) => finishDrag(event));
      window.addEventListener("pointercancel", (event) => finishDrag(event, true));

      track.addEventListener("click", (event) => {
        if (!suppressClick) return;
        suppressClick = false;
        window.clearTimeout(suppressClickTimer);
        event.preventDefault();
        event.stopPropagation();
      }, true);
    }

    track.addEventListener("scroll", () => {
      if (updatePending) return;

      updatePending = true;
      requestAnimationFrame(() => {
        updatePending = false;
        updateControls();
      });
    }, { passive: true });

    if ("ResizeObserver" in window) {
      // Re-center only when the track width changes; appending slides
      // changes the track height and must not pull a smooth scroll back.
      let lastTrackWidth = track.clientWidth;
      const resizeObserver = new ResizeObserver(() => {
        if (track.clientWidth === lastTrackWidth) return;
        lastTrackWidth = track.clientWidth;
        if (activeIndex >= 0) scrollToSlide(activeIndex, true);
        else updateControls();
      });
      resizeObserver.observe(track);
    }

    syncEndPlaceholder();
    scrollToSlide(initialIndex, true);
    updateAutoplay();
  }
}

if (document.readyState !== "loading") {
  initSnapCarousels();
} else {
  document.addEventListener("DOMContentLoaded", () => initSnapCarousels(), { once: true });
}
document.addEventListener("astro:page-load", initSnapCarousels);
