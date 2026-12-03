// Display the recorded I–280 samples in the same order as the Android demo.
(() => {
  const replay = document.querySelector('.replay');
  const canvas = replay.querySelector('canvas');
  const pen = canvas.getContext('2d');
  if (!pen) return;

  const slider = replay.querySelector('input');
  const play = replay.querySelector('button');
  const speedOut = document.querySelector('#drive-speed');
  const timeOut = document.querySelector('#drive-time');
  const distanceOut = document.querySelector('#drive-distance');
  const finalSecond = driveSamples.length - 1;
  const scenery = document.createElement('canvas');
  const vehicle = new Image();
  vehicle.src = new URL('../portfolio/unspool/replay-suv.webp', document.currentScript.src);
  vehicle.addEventListener('load', () => { if (replay.classList.contains('ready')) render(); });
  const path = driveSamples.map(([east, north, altitude, speed]) => {
    const x = 59 - north * .118 + east * .115;
    const ground = 253 + north * .015 + east * .082;
    return { x, ground, y: ground - (altitude - 6) * .42 - speed * 1.1, speed };
  });

  let position = Number(slider.value);
  let playing = false;
  let previousTime;
  let frame;

  function line(context, x, y, endX, endY, color, width = 1) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(endX, endY);
    context.stroke();
  }

  function sizeScene() {
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * density);
    const height = Math.round(canvas.clientHeight * density);
    if (!width || !height) return;
    canvas.width = scenery.width = width;
    canvas.height = scenery.height = height;
    const background = scenery.getContext('2d');
    background.scale(width / 1040, height / 350);
    for (let column = -11; column <= 17; column++) {
      const x = column * 68;
      line(background, x, 308, x + 378, 135, '#344c56', .75);
      line(background, x, 135, x + 210, 308, '#2d454e', .75);
    }
    for (let i = 1; i < path.length; i++) {
      const start = path[i - 1];
      const end = path[i];
      const hue = 185 + end.speed * .74;
      const wall = background.createLinearGradient(end.x, end.y, end.x, end.ground + 1);
      wall.addColorStop(0, 'hsla(' + hue + ',80%,65%,.95)');
      wall.addColorStop(1, 'hsla(' + hue + ',62%,36%,.24)');
      background.fillStyle = wall;
      background.beginPath();
      background.moveTo(start.x, start.ground);
      background.lineTo(start.x, start.y);
      background.lineTo(end.x, end.y);
      background.lineTo(end.x, end.ground);
      background.closePath();
      background.fill();
      line(background, start.x, start.y, end.x, end.y, 'hsl(' + hue + ',86%,79%)', 3);
      line(background, start.x, start.ground, end.x, end.ground, '#76a8b8');
      if (i % 5 === 0) line(background, end.x, end.y, end.x, end.ground, '#b9d8ef55');
    }
    render();
    replay.classList.add('ready');
  }

  function elapsed(second) {
    return Math.floor(second / 60) + ':' + String(second % 60).padStart(2, '0');
  }

  function render() {
    const second = Math.floor(position);
    const point = path[second];
    const speed = Math.round(point.speed);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(scenery, 0, 0);
    pen.save();
    pen.scale(canvas.width / 1040, canvas.height / 350);
    line(pen, point.x, point.y - 20, point.x, point.ground, '#efffb7', 1.75);
    pen.restore();
    // Draw the marker and its annotation uniformly even on a tall phone plot.
    const density = canvas.width / canvas.clientWidth;
    const x = point.x * canvas.width / 1040;
    const y = point.y * canvas.height / 350;
    if (vehicle.complete && vehicle.naturalWidth) {
      const width = Math.min(54, Math.max(27, canvas.clientWidth * .054)) * density;
      const height = width * vehicle.naturalHeight / vehicle.naturalWidth;
      const ground = point.ground * canvas.height / 350;
      pen.save();
      pen.translate(x, ground);
      if (second > 0 && point.x < path[second - 1].x) pen.scale(-1, 1);
      pen.drawImage(vehicle, -width / 2, -height * .73, width, height);
      pen.restore();
    }
    pen.beginPath();
    pen.arc(x, y, 4.5 * density, 0, Math.PI * 2);
    pen.fillStyle = '#e3ff9e';
    pen.fill();
    pen.font = '500 ' + Math.round(14 * density) + 'px Consolas, monospace';
    pen.textAlign = 'center';
    pen.fillText(speed + ' km/h', Math.max(38 * density, x), Math.max(16 * density, y - 23 * density));
    speedOut.textContent = speed;
    distanceOut.textContent = (driveSamples[second][4] / 1000).toFixed(2);
    timeOut.textContent = elapsed(second);
    slider.value = second;
    slider.style.setProperty('--progress', (second / finalSecond * 100) + '%');
    slider.setAttribute('aria-valuetext', elapsed(second) + ' elapsed, ' + speed + ' kilometres per hour');
  }

  function stop() {
    playing = false;
    cancelAnimationFrame(frame);
    play.textContent = position >= finalSecond ? 'Replay drive' : 'Play drive';
    play.setAttribute('aria-pressed', 'false');
  }

  function tick(time) {
    const lastSecond = Math.floor(position);
    if (previousTime !== undefined) position = Math.min(finalSecond, position + (time - previousTime) * .012);
    previousTime = time;
    if (lastSecond !== Math.floor(position)) render();
    if (position >= finalSecond) stop();
    else frame = requestAnimationFrame(tick);
  }

  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (position >= finalSecond) { position = 0; render(); }
    previousTime = undefined;
    playing = true;
    play.textContent = 'Pause drive';
    play.setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(tick);
  });
  slider.addEventListener('input', () => { position = Number(slider.value); stop(); render(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && playing) stop();
  }).observe(replay);
  slider.max = finalSecond;
  sizeScene();
  new ResizeObserver(sizeScene).observe(canvas);
})();
