export function installCursorLight(hero) {
  if (!hero || hero.querySelector(".tcs-cursor-light")) return;
  const canvas = document.createElement("canvas");
  canvas.className = "tcs-cursor-light";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  const points = [];
  const maxPoints = 46;
  let width = 1, height = 1, dpr = 1, raf = 0, lastTime = 0;
  let pointerInside = false;
  let lastPoint = null;
  let energy = 0;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function resize() {
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(hero);

  function addPoint(event) {
    const rect = hero.getBoundingClientRect();
    const point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      t: performance.now(),
      power: 0.7
    };
    if (lastPoint) {
      const dx = point.x - lastPoint.x;
      const dy = point.y - lastPoint.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 1.5) return;
      const steps = Math.min(8, Math.max(1, Math.ceil(distance / 10)));
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        points.push({
          x: lastPoint.x + dx * f,
          y: lastPoint.y + dy * f,
          t: point.t,
          power: Math.min(1.5, 0.55 + distance / 95)
        });
      }
    } else {
      points.push(point);
    }
    lastPoint = point;
    while (points.length > maxPoints) points.shift();
    energy = Math.min(1, energy + 0.28);
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function pathFor(list, offset = 0, phase = 0) {
    if (list.length < 2) return;
    ctx.beginPath();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const before = list[Math.max(0, i - 1)];
      const after = list[Math.min(list.length - 1, i + 1)];
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      const wave = Math.sin(i * 0.34 + phase) * offset;
      const x = p.x - (dy / length) * wave;
      const y = p.y + (dx / length) * wave;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const prev = list[i - 1];
        const pdx = after.x - prev.x;
        const pdy = after.y - prev.y;
        const plen = Math.hypot(pdx, pdy) || 1;
        const px = prev.x - (pdy / plen) * Math.sin((i - 1) * 0.34 + phase) * offset;
        const py = prev.y + (pdx / plen) * Math.sin((i - 1) * 0.34 + phase) * offset;
        ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    }
    const p = list[list.length - 1];
    ctx.lineTo(p.x, p.y);
  }

  function draw(now) {
    raf = 0;
    if (reduce.matches) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    ctx.clearRect(0, 0, width, height);

    const age = now - (points[points.length - 1]?.t || now);
    const fade = Math.max(0, 1 - age / 1450);
    const strength = fade * energy;
    if (points.length > 1 && strength > 0.008) {
      const tail = points.slice(-Math.max(3, Math.floor(points.length * fade)));
      const head = tail[tail.length - 1];
      const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 92);
      glow.addColorStop(0, `rgba(255,250,231,${0.20 * strength})`);
      glow.addColorStop(0.28, `rgba(206,190,151,${0.095 * strength})`);
      glow.addColorStop(1, "rgba(206,190,151,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 92, 0, Math.PI * 2);
      ctx.fill();

      const layers = [
        { offset: 13, width: 13, color: `rgba(193,174,132,${0.07 * strength})`, blur: 17, phase: 0.3 },
        { offset: 6, width: 4.5, color: `rgba(255,249,225,${0.22 * strength})`, blur: 8, phase: 1.2 },
        { offset: 2.2, width: 1.25, color: `rgba(255,255,250,${0.72 * strength})`, blur: 3, phase: 2.1 },
        { offset: 0, width: 0.65, color: `rgba(173,151,111,${0.52 * strength})`, blur: 1, phase: 0 }
      ];
      for (const layer of layers) {
        pathFor(tail, layer.offset, layer.phase);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = layer.blur;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "source-over";
    }

    energy *= Math.pow(0.90, dt * 60);
    while (points.length && now - points[0].t > 1800) points.shift();
    if (strength > 0.008 || points.length > 1) raf = requestAnimationFrame(draw);
    else {
      points.length = 0;
      lastPoint = null;
      lastTime = 0;
    }
  }

  hero.addEventListener("pointerenter", () => { pointerInside = true; });
  hero.addEventListener("pointermove", event => {
    pointerInside = true;
    addPoint(event);
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    pointerInside = false;
    lastPoint = null;
  }, { passive: true });
  hero.addEventListener("pointerdown", event => {
    addPoint(event);
    energy = 1;
  }, { passive: true });
  window.addEventListener("pagehide", () => {
    if (raf) cancelAnimationFrame(raf);
    observer.disconnect();
  }, { once: true });
  resize();
}
