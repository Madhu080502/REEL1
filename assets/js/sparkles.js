(() => {
  const canvas = document.getElementById("sparklesCanvas");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let tickCount = 0;
  const particles = [];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createParticle() {
    return { 
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.18 - Math.random() * 0.42,
      alpha: Math.random(),
      delta: (Math.random() * 0.018 + 0.006) * (Math.random() < 0.5 ? -1 : 1),
      color: Math.random() < 0.55 ? "#fde68a" : "#fda4af"
    };
  }

  function init() {
    resize();
    particles.length = 0;
    for (let i = 0; i < 95; i += 1) {
      particles.push(createParticle());
    }
  }

  function drawRibbonArc() {
    const cx = width * 0.5;
    const cy = height * 0.53;
    const rx = Math.min(width * 0.46, 220);
    const ry = 56;
    const rot = -0.26 + Math.sin(tickCount * 0.012) * 0.06;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
    grad.addColorStop(0, "rgba(251, 113, 133, 0)");
    grad.addColorStop(0.35, "rgba(253, 230, 138, 0.45)");
    grad.addColorStop(0.7, "rgba(244, 114, 182, 0.5)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, -0.35, Math.PI + 0.35);
    ctx.stroke();
    ctx.restore();
  }

  function tick() {
    tickCount += 1;
    ctx.clearRect(0, 0, width, height);

    drawRibbonArc();

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha += p.delta;

      if (p.alpha <= 0.08 || p.alpha >= 1) p.delta *= -1;
      if (p.y < -12 || p.x < -12 || p.x > width + 12) {
        Object.assign(p, createParticle(), { y: height + 12 });
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  init();
  tick();
})();