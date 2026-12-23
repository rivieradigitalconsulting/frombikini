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
