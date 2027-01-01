(() => {
  const photoInput = document.getElementById("photoInput");
  const clearBtn = document.getElementById("clearBtn");
  const dropStage = document.getElementById("dropStage");
  const dropHint = document.getElementById("dropHint");
  const cardFrame = document.getElementById("cardFrame");
  const blinkOverlay = document.getElementById("blinkOverlay");

  const asciiCanvas = document.getElementById("asciiCanvas");
  const ghostMidCanvas = document.getElementById("ghostMidCanvas");
  const ghostBackCanvas = document.getElementById("ghostBackCanvas");

  const sampleCanvas = document.createElement("canvas");
  const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });

  const ramp = " .:-=+*#%@";
  const images = []; 
  const objectUrls = [];

  let currentIndex = 0;
  let cycleCount = 0;
  let isTransitioning = false;
  let loopTimer = null;

  function makePlaceholderDataUrl() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <rect width="600" height="800" fill="#0b1229"/>
      <circle cx="300" cy="350" r="145" fill="#1e293b"/>
      <circle cx="248" cy="326" r="22" fill="#f8fafc"/>
      <circle cx="352" cy="326" r="22" fill="#f8fafc"/>
      <path d="M225 450 Q300 520 375 450" stroke="#fda4af" stroke-width="14" fill="none" stroke-linecap="round"/>
      <text x="300" y="655" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="22">Upload photos for 2027 loop</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function revokeAllUrls() {
    while (objectUrls.length) {
      URL.revokeObjectURL(objectUrls.pop());
    }
  }

  function getPhotoColorMode(index) {
    return (index + cycleCount) % 2 === 0 ? "color" : "bw";
  }

  function drawAsciiToCanvas(targetCanvas, img, index, cellSize = 7, alpha = 1) {
    if (!img || !img.complete || !img.naturalWidth) return;
    const ctx = targetCanvas.getContext("2d");
    const mode = getPhotoColorMode(index);

    const cols = Math.floor(targetCanvas.width / cellSize);
    const rows = Math.floor(targetCanvas.height / (cellSize * 1.15));

    sampleCanvas.width = cols;
    sampleCanvas.height = rows;

    sctx.fillStyle = "#000";
    sctx.fillRect(0, 0, cols, rows);

    const scale = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (cols - dw) * 0.5;
    const dy = (rows - dh) * 0.4;

    sctx.filter = mode === "color"
      ? "contrast(1.24) saturate(1.28) brightness(1.05)"
      : "grayscale(100%) contrast(1.42) brightness(1.06)";
    sctx.drawImage(img, dx, dy, dw, dh);
    sctx.filter = "none";

    const data = sctx.getImageData(0, 0, cols, rows).data;

    ctx.fillStyle = "#050814";
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(cellSize * 1.15)}px ui-monospace, Menlo, monospace`;
    ctx.textBaseline = "top";

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const idx = (y * cols + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const curved = Math.pow(lum, 0.72);
        const ch = ramp[Math.min(ramp.length - 1, Math.floor(curved * ramp.length))];
        if (ch === " ") continue;

        if (mode === "color") {
          const boost = 0.58 + curved * 0.74;
          ctx.fillStyle = `rgb(${Math.min(255, Math.round(r * boost))}, ${Math.min(255, Math.round(g * boost))}, ${Math.min(255, Math.round(b * boost))})`;
        } else {
          const shade = Math.round(78 + curved * 177);
          ctx.fillStyle = `rgb(${shade}, ${shade}, ${Math.min(255, shade + 14)})`;
        }

        ctx.fillText(ch, x * cellSize, y * cellSize * 1.15);
      }
    }
    ctx.globalAlpha = 1;
  }

  function renderStack() {
    if (!images.length) return;
    const mainImg = images[currentIndex];
    const midImg = images[(currentIndex + 1) % images.length];
    const backImg = images[(currentIndex + 2) % images.length];

    drawAsciiToCanvas(asciiCanvas, mainImg, currentIndex, 7, 1);
    drawAsciiToCanvas(ghostMidCanvas, midImg, currentIndex + 1, 9, 0.85);
    drawAsciiToCanvas(ghostBackCanvas, backImg, currentIndex + 2, 11, 0.7);
  }

  function setLids(percent) {
    blinkOverlay.style.setProperty("--lid-height", `${percent}%`);
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Calm, natural 3D rotation + blink swap
  async function blinkRotateNext() {
    if (isTransitioning || images.length < 2) return;
    isTransitioning = true;

    cardFrame.classList.add("is-rotating");

    await wait(850);
    setLids(52);

    await wait(620);
    const nextIndex = (currentIndex + 1) % images.length;
    if (nextIndex === 0) cycleCount += 1;
    currentIndex = nextIndex;
    renderStack();

    setLids(0);

    await wait(850);
    cardFrame.style.transition = "none";
    cardFrame.classList.remove("is-rotating");
    void cardFrame.offsetWidth;
    cardFrame.style.transition = "";

    isTransitioning = false;
  }

  function startAutoLoop() {
    if (loopTimer) clearInterval(loopTimer);
    loopTimer = setInterval(() => {
      if (images.length > 1) blinkRotateNext();
    }, 5200);
  }

  function addUploadedFiles(fileList, { replace = true } = {}) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    if (replace) {
      revokeAllUrls();
      images.length = 0;
      currentIndex = 0;
      cycleCount = 0;
    }

    const startLen = images.length;
    let loaded = 0;

    files.forEach((file, i) => {
      const url = URL.createObjectURL(file);
      objectUrls.push(url);

      const img = new Image();
      img.onload = () => {
        images[startLen + i] = img;
        loaded += 1;
        dropHint.classList.add("is-hidden");
        if (loaded === 1 && replace) {
          currentIndex = 0;
          renderStack();
        } else {
          renderStack();
        }
      };
      img.src = url;
    });
  }

  photoInput.addEventListener("change", (event) => {
    addUploadedFiles(event.target.files, { replace: true });
    photoInput.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropStage.addEventListener(evt, (e) => {
      e.preventDefault();
      dropStage.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropStage.addEventListener(evt, (e) => {
      e.preventDefault();
      dropStage.classList.remove("is-dragover");
    });
  });

  dropStage.addEventListener("drop", (e) => {
    addUploadedFiles(e.dataTransfer?.files, { replace: false });
  });

  clearBtn.addEventListener("click", () => {
    revokeAllUrls();
    images.length = 0;
    currentIndex = 0;
    cycleCount = 0;
    dropHint.classList.remove("is-hidden");

    const placeholder = new Image();
    placeholder.onload = () => {
      images.push(placeholder);
      renderStack();
    };
    placeholder.src = makePlaceholderDataUrl();
  });

  clearBtn.click();
  startAutoLoop();
})();