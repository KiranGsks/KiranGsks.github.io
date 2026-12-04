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
          .layers { position:absolute; inset:0; background:#050706; container-type:inline-size }
          img { position:absolute; max-width:none }
          .digit { position:absolute; display:grid; place-items:center; container-type:size; color:#f6dfad;
                   font:700 7.3cqw/1 "Libre Caslon Text", Georgia, serif }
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
    const today = new Date().getDay();
    const layers = watchLayers[this.getAttribute('face')]
      .filter(([, , , , , , , rate]) => typeof rate !== 'string' || rate === 'day:' + today);
    const images = layers.map(([file, x, y, width, height, pivotX, pivotY, rate]) => {
      const box = {
        left: x / 6 + '%', top: y / 6 + '%',
        width: width / 6 + '%', height: height / 6 + '%',
        transformOrigin: pivotX * 100 + '% ' + pivotY * 100 + '%'
      };
      // '#7': a drum digit drawn as text (the WFF draws it with PartText)
      if (file.startsWith('#')) {
        const digit = document.createElement('span');
        digit.className = 'digit';
        digit.textContent = file.slice(1);
        Object.assign(digit.style, box);
        stack.append(digit);
        return Promise.resolve();
      }
      const image = new Image();
      image.alt = '';
      Object.assign(image.style, box);
      image.src = new URL(file, dialDirectory);
      stack.append(image);
      if (typeof rate === 'number' && rate) this.moving.push({ image, rate });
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

  // Whole seconds, as the faces' own expressions see them: [SECONDS_IN_DAY] turns the gears a step
  // a second, and with sweep seconds off (every face's default) the second hand ticks, not sweeps.
  drawTime() {
    const now = new Date();
    const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    for (const { image, rate } of this.moving) {
      image.style.transform = 'rotate(' + (seconds * rate % 360) + 'deg)';
    }
  }

  sync = () => {
    clearTimeout(this.timer);
    if (!this.ready || !this.isConnected || !this.visible || document.hidden || this.hasAttribute('paused')) return;
    this.drawTime();
    this.timer = setTimeout(this.sync, 1005 - new Date().getMilliseconds());   // just after the next whole second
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

// Each dial's frame carries a pause disc (.loop-pause in assets/css/home.css), and so does a film frame
// beside them that shares it ([data-loop-frame][data-loop-shared], the Indigo render). Any of them pauses
// every dial and every clip in the section together (loop-video.js listens for 'dials-paused').
{
  const dials = [...document.querySelectorAll('roko-watch')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const legacy = document.getElementById('dial-motion');      // the catalogue's text button
  const discs = [];
  const icon = on => on
    ? '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1"/><rect x="8" y="2" width="3" height="10" rx="1"/></svg>'
    : '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6L11.6 7z"/></svg>';
  function pauseDials(paused, fromUser) {
    for (const dial of dials) dial.toggleAttribute('paused', paused);
    for (const b of discs) { b.innerHTML = icon(!paused); b.setAttribute('aria-label', paused ? 'Play the watch faces' : 'Pause the watch faces'); }
    if (legacy) { legacy.textContent = paused ? 'Run dials' : 'Pause dials'; legacy.hidden = false; }
    if (fromUser && dials[0]) dials[0].dispatchEvent(new CustomEvent('dials-paused', { bubbles: true, detail: paused }));
  }
  const films = dials[0]?.closest('section')?.querySelectorAll('[data-loop-frame][data-loop-shared]') ?? [];
  if (!legacy) for (const frame of [...dials.map(dial => dial.parentElement), ...films]) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'loop-pause' });
    frame.style.position ||= 'relative';
    frame.append(b);
    discs.push(b);
  }
  const toggle = () => pauseDials(!dials[0].hasAttribute('paused'), true);
  for (const b of discs) b.addEventListener('click', toggle);
  legacy?.addEventListener('click', toggle);
  pauseDials(reduced.matches, false);
  reduced.addEventListener('change', () => pauseDials(reduced.matches, false));
}
