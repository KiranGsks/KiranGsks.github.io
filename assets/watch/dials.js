const dialDirectory = new URL('.', document.currentScript.src);

// Original WFF bounds use a 600-unit dial. Each moving layer has its own
// pivot and angular speed, including the gears behind the dial openings.
class StudioDial extends HTMLElement {
  static get observedAttributes() { return ['paused']; }

  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host { display:block; position:relative; aspect-ratio:1; border-radius:50%; overflow:hidden; background:#070a09 }
          slot::slotted(img) { display:block; width:100%; height:100% }
          .layers { position:absolute; inset:0; background:#050706 }
          img { position:absolute; max-width:none }
        </style>
        <slot></slot><div class="layers" hidden></div>`;
    }
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && !this.loading) this.loading = this.loadLayers();
      this.sync();
    });
    this.observer.observe(this);
    document.addEventListener('visibilitychange', this.sync);
  }

  async loadLayers() {
    const stack = this.shadowRoot.querySelector('.layers');
    this.moving = [];
    const images = watchLayers[this.getAttribute('face')].map(([file, x, y, width, height, pivotX, pivotY, rate]) => {
      const image = new Image();
      image.alt = '';
      Object.assign(image.style, {
        left: x / 6 + '%', top: y / 6 + '%',
        width: width / 6 + '%', height: height / 6 + '%',
        transformOrigin: pivotX * 100 + '% ' + pivotY * 100 + '%'
      });
      image.src = new URL(file, dialDirectory);
      stack.append(image);
      if (rate) this.moving.push({ image, rate });
      return image.decode();
    });
    try {
      await Promise.all(images);
    } catch {
      return; // The static dial stays visible if a layer cannot load.
    }
    this.ready = true;
    this.drawTime();
    stack.hidden = false;
    this.sync();
  }

  drawTime() {
    const now = new Date();
    const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
    for (const { image, rate } of this.moving) {
      image.style.transform = 'rotate(' + (seconds * rate % 360) + 'deg)';
    }
  }

  sync = () => {
    clearTimeout(this.timer);
    if (!this.ready || !this.isConnected || !this.visible || document.hidden || this.hasAttribute('paused')) return;
    this.drawTime();
    this.timer = setTimeout(this.sync, 1000 / 15);
  };

  attributeChangedCallback() { this.sync(); }

  disconnectedCallback() {
    this.visible = false;
    this.observer.disconnect();
    clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.sync);
  }
}

customElements.define('roko-watch', StudioDial);

const dialMotionButton = document.getElementById('dial-motion');
if (dialMotionButton) {
  const dials = document.querySelectorAll('roko-watch');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function pauseDials(paused) {
    for (const dial of dials) dial.toggleAttribute('paused', paused);
    dialMotionButton.textContent = paused ? 'Run dials' : 'Pause dials';
  }
  pauseDials(reduced.matches);
  dialMotionButton.hidden = false;
  reduced.addEventListener('change', () => pauseDials(reduced.matches));
  dialMotionButton.addEventListener('click', () => pauseDials(!dials[0].hasAttribute('paused')));
}
