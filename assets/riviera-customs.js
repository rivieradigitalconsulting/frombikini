/**
 * Size guide slot (product page)
 *
 * The Kiwi app injects its size guide link once, inside the quantity selector block. The theme replaces that block every time
 * the variant changes, and the link was lost with it. The slot adopts the link: it is moved next to the size option, and the
 * same element (with the listeners of the app) is put back whenever the variant picker is rendered again.
 */
var sizeGuideLink = null;

var SizeGuideSlot = class extends HTMLElement {
  #observer = null;

  connectedCallback() {
    this.#adopt();
    this.#observer = new MutationObserver(() => this.#adopt());
    this.#observer.observe(this.closest("product-rerender") ?? document.body, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this.#observer?.disconnect();
  }

  #adopt() {
    const injected = Array.from(document.querySelectorAll(".product-info .ks-chart-container")).find((element) => !this.contains(element));

    if (injected) {
      sizeGuideLink = injected;
    }

    if (sizeGuideLink && this.firstElementChild !== sizeGuideLink) {
      this.replaceChildren(sizeGuideLink);
    }
  }
};

if (!window.customElements.get("size-guide-slot")) {
  window.customElements.define("size-guide-slot", SizeGuideSlot);
}

/**
 * Swipe gallery on the product cards (collection page and carousels)
 *
 * The images are in a native scroller, so touch and trackpad need no code. This element keeps the segmented line in sync with the
 * scroll, moves the gallery with the arrows, and shows the second image while a mouse is over the card.
 */
var CardGallery = class extends HTMLElement {
  #abortController = null;
  #observer = null;
  #target = null;
  #targetTimeout = null;

  connectedCallback() {
    this.track = this.querySelector(".card-gallery__track");
    this.viewport = this.querySelector(".card-gallery__viewport");
    this.segments = Array.from(this.querySelectorAll(".card-gallery__segment"));

    if (!this.track || this.count < 2) {
      return;
    }

    this.#abortController = new AbortController();
    const options = { signal: this.#abortController.signal };

    this.track.addEventListener("scroll", () => this.#updateLine(), { ...options, passive: true });
    this.viewport.addEventListener("pointerenter", (event) => this.#onPointerEnter(event), options);
    this.viewport.addEventListener("pointerleave", (event) => this.#onPointerLeave(event), options);
    this.viewport.addEventListener("touchstart", () => this.#loadImages(), { ...options, passive: true });
    this.viewport.addEventListener("focusin", () => this.#loadImages(), options);

    this.querySelectorAll(".card-gallery__arrow").forEach((arrow) => {
      arrow.addEventListener("mousedown", (event) => event.stopPropagation(), options); // Do not start the drag of the carousel
      arrow.addEventListener("click", () => this.#step(Number(arrow.dataset.direction)), options);
    });

    // The second image is loaded as the card gets close to the screen, so that it is ready for the hover or the first swipe
    this.#observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.#loadImages(1);
        this.#observer.disconnect();
      }
    }, { rootMargin: "200px 0px" });
    this.#observer.observe(this);
  }

  disconnectedCallback() {
    this.#abortController?.abort();
    this.#observer?.disconnect();
    clearTimeout(this.#targetTimeout);
  }

  get count() {
    return this.track.children.length;
  }

  get slideDistance() {
    return (this.track.scrollWidth - this.track.clientWidth) / (this.count - 1);
  }

  get index() {
    return Math.round(Math.abs(this.track.scrollLeft) / (this.slideDistance || 1));
  }

  #goTo(index, smooth = false) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const direction = getComputedStyle(this.track).direction === "rtl" ? -1 : 1;

    this.track.scrollTo({ left: index * this.slideDistance * direction, behavior: smooth && !reducedMotion ? "smooth" : "instant" });
  }

  // When the arrow is clicked quickly the scroll is still running, so we start from where the gallery is going
  #step(direction) {
    this.#target = ((this.#target ?? this.index) + direction + this.count) % this.count;
    this.#loadImages();
    this.#goTo(this.#target, true);

    clearTimeout(this.#targetTimeout);
    this.#targetTimeout = setTimeout(() => this.#target = null, 500);
  }

  #onPointerEnter(event) {
    if (event.pointerType !== "mouse") {
      return;
    }

    this.#loadImages();

    if (this.hasAttribute("hover-image")) {
      this.#goTo(1);
    }
  }

  #onPointerLeave(event) {
    if (event.pointerType !== "mouse") {
      return;
    }

    clearTimeout(this.#targetTimeout);
    this.#target = null;
    this.#goTo(0);
  }

  #loadImages(limit = Infinity) {
    Array.from(this.querySelectorAll('.card-gallery__slide > img')).slice(0, limit).forEach((image) => image.loading = "eager");
  }

  #updateLine() {
    this.segments.forEach((segment, index) => segment.classList.toggle("is-active", index === this.index));
  }
};

if (!window.customElements.get("card-gallery")) {
  window.customElements.define("card-gallery", CardGallery);
}
