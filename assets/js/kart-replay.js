/* Unspool kart replay: one recorded session (assets/media/unspool/kart.js, built by tools/media/build.py
   from the Unspool share log) on an OpenStreetMap map (Leaflet, loaded only when the section comes near),
   coloured by speed, with play, a scrubber and a jump to each lap. Before the map loads, a canvas trace
   of the same route stands in its place.

   Reduced motion: nothing plays by itself; the view opens on the fastest lap's finish. */
(() => {
  const D = window.UNSPOOL_KART;
  if (!D) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = D.points.map(([t, lat, lon, kmh, lap]) => ({ t, lat, lon, kmh, lap }));
  const T = P[P.length - 1].t;
  const vmax = Math.max(...P.map(p => p.kmh));
  const lapStart = {};
  for (const p of P) if (!(p.lap in lapStart)) lapStart[p.lap] = p.t;
  const fastest = String(D.laps.indexOf(Math.min(...D.laps)) + 1);
  const ORANGE = '#FF6A2B';
  const dark = () => document.documentElement.dataset.scheme === 'dark';

  const fmtClock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // the sample at time t, interpolated between the two logged rows around it
  function at(t) {
    const i = P.findIndex(p => p.t > t);
    if (i <= 0) return { ...P[i === 0 ? 0 : P.length - 1], i: i === 0 ? 0 : P.length - 1 };
    const a = P[i - 1], b = P[i], k = (t - a.t) / (b.t - a.t || 1);
    return { t, lat: a.lat + (b.lat - a.lat) * k, lon: a.lon + (b.lon - a.lon) * k,
             kmh: a.kmh + (b.kmh - a.kmh) * k, lap: a.lap, i: i - 1 };
  }
  // slow -> fast: the app's teal to its orange
  const ramp = kmh => {
    const k = Math.min(1, Math.max(0, (kmh - 15) / (vmax - 15)));
    const c0 = [90, 170, 166], c1 = [255, 106, 43];
    return 'rgb(' + c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',') + ')';
  };

  /* a canvas projection of the route that fits a box, north up */
  function projector(w, h, pad) {
    const lat0 = P.reduce((s, p) => s + p.lat, 0) / P.length;
    const kx = Math.cos(lat0 * Math.PI / 180);
    const xs = P.map(p => p.lon * kx), ys = P.map(p => -p.lat);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
    const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2;
    return p => [ox + (p.lon * kx - x0) * s, oy + (-p.lat - y0) * s];
  }

  function drawTrace(canvas, t) {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(r.width * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, r.width, r.height);
    const pr = projector(r.width, r.height, 28);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 7; g.strokeStyle = dark() ? 'rgba(233,237,245,.14)' : 'rgba(20,35,63,.14)';
    g.beginPath(); P.forEach((p, i) => { const [x, y] = pr(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    const now = at(t);
    g.lineWidth = 3.5;
    for (let i = 1; i <= now.i; i++) {
      g.strokeStyle = ramp(P[i].kmh);
      g.beginPath(); g.moveTo(...pr(P[i - 1])); g.lineTo(...pr(P[i])); g.stroke();
    }
    const [x, y] = pr(now);
    g.fillStyle = ORANGE; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    return now;
  }

  /* the replay clock: runs only while playing, on screen and with the tab visible */
  function player(host, rate, step) {
    let t = 0, last = 0, playing = false, raf = 0, visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && playing) go(); }).observe(host);
    const frame = now => {
      raf = 0;
      if (!playing || !visible || document.hidden) return;
      if (last) t = (t + (now - last) / 1000 * rate) % T;
      last = now;
      step(t);
      raf = requestAnimationFrame(frame);
    };
    const go = () => { last = 0; if (!raf) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && playing) go(); });
    return {
      seek(v) { t = v; step(t); },
      get t() { return t; },
      get playing() { return playing; },
      set playing(v) { playing = v; if (v) go(); }
    };
  }

  for (const host of document.querySelectorAll('[data-kart="map"]')) {
    const mapBox = host.querySelector('.kart-map');
    const canvas = host.querySelector('canvas');
    const scrub = host.querySelector('input[type="range"]');
    const playBtn = host.querySelector('[data-kart-play]');
    const speed = host.querySelector('[data-kart-speed]');
    const clock = host.querySelector('[data-kart-clock]');
    const lapOut = host.querySelector('[data-kart-lap]');
    const rows = [...host.querySelectorAll('[data-lap]')];
    scrub.max = Math.floor(T);
    let marker = null, trail = null, map = null;
    const toLatLng = q => [q.lat, q.lon];

    const readout = now => {
      speed.textContent = Math.round(now.kmh);
      clock.textContent = fmtClock(now.t - (lapStart[now.lap] ?? 0));
      lapOut.textContent = /^\d$/.test(now.lap) ? 'Lap ' + now.lap : now.lap === 'OUT' ? 'Out lap' : 'In lap';
      scrub.value = Math.floor(now.t);
      for (const r of rows) r.classList.toggle('is-on', r.dataset.lap === now.lap);
    };
    const step = t => {
      const now = map ? at(t) : drawTrace(canvas, t);
      if (!now) return;
      if (map) {
        marker.setLatLng(toLatLng(now));
        trail.setLatLngs(P.slice(0, now.i + 1).map(toLatLng).concat([toLatLng(now)]));
      }
      readout(now);
    };
    const p = player(host, 6, step);
    const end = lapStart[String(+fastest + 1)] ?? lapStart.IN;
    p.seek(end - 0.5);
    const setPlay = v => {
      p.playing = v;
      playBtn.setAttribute('aria-pressed', String(v));
      playBtn.textContent = v ? 'Pause the replay' : 'Play the replay';
    };
    playBtn.addEventListener('click', () => setPlay(!p.playing));
    scrub.addEventListener('input', () => { setPlay(false); p.seek(+scrub.value); });
    for (const r of rows) r.querySelector('button')?.addEventListener('click', () => {
      p.seek(lapStart[r.dataset.lap]); setPlay(!reduced);
    });
    addEventListener('resize', () => { if (!map) step(p.t); });
    document.addEventListener('themechange', () => { if (!map) step(p.t); });

    // Leaflet and the map tiles load only once the section is near the screen
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      try {
        await new Promise((ok, no) => {
          const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: host.dataset.leafletCss });
          document.head.append(css);
          const s = Object.assign(document.createElement('script'), { src: host.dataset.leafletJs, onload: ok, onerror: no });
          document.head.append(s);
        });
        const L = window.L;
        map = L.map(mapBox, { zoomControl: false, scrollWheelZoom: false, dragging: !matchMedia('(pointer: coarse)').matches,
                              attributionControl: true, keyboard: false, zoomSnap: 0.25, fadeAnimation: false, zoomAnimation: false });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        L.control.zoom({ position: 'topright' }).addTo(map);
        for (let i = 1; i < P.length; i++) {
          L.polyline([toLatLng(P[i - 1]), toLatLng(P[i])], { color: ramp(P[i].kmh), weight: 5, opacity: .45, interactive: false }).addTo(map);
        }
        trail = L.polyline([], { color: ORANGE, weight: 4, opacity: .95, interactive: false }).addTo(map);
        marker = L.circleMarker(toLatLng(P[0]), { radius: 8, color: '#fff', weight: 2.5, fillColor: ORANGE, fillOpacity: 1, interactive: false }).addTo(map);
        map.fitBounds(L.latLngBounds(P.map(toLatLng)), { padding: [16, 16] });
        host.classList.add('has-map');
        step(p.t);
      } catch { /* the canvas trace stays */ }
    }, { rootMargin: '400px 0px' });
    io.observe(host);
  }
})();
