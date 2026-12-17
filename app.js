(() => {
  'use strict';

  const TARGET_WORD = 'ambar';
  const OPEN_DELAY_MS = 1450;

  const scene = document.getElementById('scene');
  const bgImage = document.getElementById('bg-image');
  const ambientCanvas = document.getElementById('ambient-canvas');
  const sparkleCanvas = document.getElementById('sparkle-canvas');
  const giftBox = document.getElementById('gift-box');
  const guessForm = document.getElementById('guess-form');
  const colorInput = document.getElementById('color-input');
  const videoOverlay = document.getElementById('video-overlay');
  const giftVideo = document.getElementById('gift-video');
  const playFallbackBtn = document.getElementById('play-fallback-btn');
  const closeVideoBtn = document.getElementById('close-video-btn');

  const ambientCtx = ambientCanvas.getContext('2d');
  const sparkleCtx = sparkleCanvas.getContext('2d');

  let viewportW = window.innerWidth;
  let viewportH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let isUnlocked = false;
  let openTimeoutId = null;

  /**
   * Normaliza el texto ingresado: quita espacios extremos, elimina tildes/diacríticos
   * y convierte a minúsculas.
   */
  function normalizeGuess(value) {
    return String(value || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  /**
   * Coordenadas normalizadas (0..1) alineadas con las luces reales de assets/background.jpg
   */
  const LIGHT_POINTS = [
    // Farol central-izquierdo (efecto llama cálida de vela)
    { x: 0.365, y: 0.295, r: 0.115, type: 'lantern', phase: 0.2, speed: 1.9 },

    // Vela cálida sobre el alféizar de la ventana
    { x: 0.680, y: 0.348, r: 0.068, type: 'candle', phase: 1.4, speed: 1.5 },

    // Luces cálidas del árbol de Navidad (izquierda)
    { x: 0.138, y: 0.018, r: 0.040, type: 'tree', phase: 0.4, speed: 1.05 },
    { x: 0.175, y: 0.062, r: 0.044, type: 'tree', phase: 2.1, speed: 0.92 },
    { x: 0.024, y: 0.095, r: 0.036, type: 'tree', phase: 3.7, speed: 1.18 },
    { x: 0.104, y: 0.132, r: 0.045, type: 'tree', phase: 1.1, speed: 0.85 },
    { x: 0.205, y: 0.125, r: 0.042, type: 'tree', phase: 4.5, speed: 1.12 },
    { x: 0.168, y: 0.168, r: 0.046, type: 'tree', phase: 2.9, speed: 0.78 },
    { x: 0.018, y: 0.198, r: 0.038, type: 'tree', phase: 5.2, speed: 1.24 },
    { x: 0.098, y: 0.242, r: 0.048, type: 'tree', phase: 0.8, speed: 0.96 },
    { x: 0.215, y: 0.244, r: 0.046, type: 'tree', phase: 3.3, speed: 1.08 },
    { x: 0.152, y: 0.312, r: 0.044, type: 'tree', phase: 1.9, speed: 0.88 },
    { x: 0.012, y: 0.348, r: 0.038, type: 'tree', phase: 4.1, speed: 1.15 },
    { x: 0.252, y: 0.338, r: 0.048, type: 'tree', phase: 2.5, speed: 0.94 },
    { x: 0.202, y: 0.388, r: 0.048, type: 'tree', phase: 5.6, speed: 1.02 },
    { x: 0.132, y: 0.466, r: 0.045, type: 'tree', phase: 1.6, speed: 0.86 },
    { x: 0.258, y: 0.465, r: 0.050, type: 'tree', phase: 3.9, speed: 1.14 },
    { x: 0.228, y: 0.530, r: 0.048, type: 'tree', phase: 0.5, speed: 0.91 },
    { x: 0.028, y: 0.556, r: 0.038, type: 'tree', phase: 2.7, speed: 1.21 },
    { x: 0.318, y: 0.538, r: 0.042, type: 'tree', phase: 4.8, speed: 0.99 },

    // Guirnalda de luces bokeh frente a la ventana nevada (derecha)
    { x: 0.492, y: 0.180, r: 0.045, type: 'garland', phase: 0.9, speed: 0.84 },
    { x: 0.510, y: 0.228, r: 0.048, type: 'garland', phase: 2.3, speed: 1.06 },
    { x: 0.480, y: 0.262, r: 0.046, type: 'garland', phase: 4.0, speed: 0.93 },
    { x: 0.468, y: 0.292, r: 0.046, type: 'garland', phase: 1.5, speed: 1.12 },
    { x: 0.516, y: 0.296, r: 0.048, type: 'garland', phase: 3.1, speed: 0.89 },
    { x: 0.502, y: 0.358, r: 0.048, type: 'garland', phase: 5.4, speed: 1.01 },
    { x: 0.546, y: 0.400, r: 0.050, type: 'garland', phase: 0.6, speed: 0.95 },
    { x: 0.584, y: 0.355, r: 0.046, type: 'garland', phase: 2.8, speed: 1.17 },
    { x: 0.652, y: 0.380, r: 0.048, type: 'garland', phase: 4.3, speed: 0.87 },
    { x: 0.735, y: 0.395, r: 0.052, type: 'garland', phase: 1.2, speed: 1.04 },
    { x: 0.812, y: 0.360, r: 0.048, type: 'garland', phase: 3.6, speed: 0.91 },
    { x: 0.834, y: 0.410, r: 0.046, type: 'garland', phase: 5.1, speed: 1.15 },
    { x: 0.868, y: 0.386, r: 0.044, type: 'garland', phase: 0.3, speed: 0.98 },
    { x: 0.888, y: 0.358, r: 0.044, type: 'garland', phase: 2.4, speed: 1.09 },
    { x: 0.906, y: 0.426, r: 0.044, type: 'garland', phase: 4.6, speed: 0.86 },
    { x: 0.946, y: 0.354, r: 0.042, type: 'garland', phase: 1.8, speed: 1.03 },

    // Pequeña luz cálida entre el pino y bayas del primer plano
    { x: 0.480, y: 0.930, r: 0.046, type: 'accent', phase: 2.0, speed: 1.25 },
  ];

  // Copos de nieve suaves cayendo naturalmente
  const snowFlakes = [];
  const SNOW_COUNT = 52;

  function createSnowFlake(randomY = true) {
    const depth = Math.random(); // 0 = lejano, 1 = cercano
    return {
      x: Math.random() * viewportW,
      y: randomY ? Math.random() * viewportH : -12 - Math.random() * 40,
      radius: 1.1 + depth * 3.1,
      speedY: 11 + depth * 22,
      driftAmp: 8 + depth * 18,
      driftFreq: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + depth * 0.34,
    };
  }

  function initSnow() {
    snowFlakes.length = 0;
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      snowFlakes.push(createSnowFlake(true));
    }
  }

  // Partículas doradas/ámbar que emergen de la caja al abrirse
  const sparkles = [];

  function spawnOpeningBurst() {
    const rect = giftBox.getBoundingClientRect();
    const originX = rect.left + rect.width * 0.5;
    const originY = rect.top + rect.height * 0.24;

    for (let i = 0; i < 95; i += 1) {
      const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
      const speed = 75 + Math.random() * 240;
      const warmChoice = Math.random();
      let color = '255, 224, 146';
      if (warmChoice < 0.38) {
        color = '255, 182, 62'; // Ámbar intenso
      } else if (warmChoice < 0.65) {
        color = '255, 244, 206'; // Destello crema dorado
      }

      sparkles.push({
        x: originX + (Math.random() - 0.5) * rect.width * 0.55,
        y: originY + (Math.random() - 0.5) * 14,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - 30,
        size: 1.6 + Math.random() * 4.4,
        life: 0,
        maxLife: 0.9 + Math.random() * 1.25,
        twinklePhase: Math.random() * Math.PI * 2,
        color,
      });
    }
  }

  /**
   * Calcula el rectángulo exacto que ocupa background.jpg en pantalla
   * respetando `object-fit: cover` y `object-position: 50% 55%`.
   */
  function getCoverMetrics() {
    const imgW = bgImage.naturalWidth || 1024;
    const imgH = bgImage.naturalHeight || 768;
    const scale = Math.max(viewportW / imgW, viewportH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const offsetX = (viewportW - drawW) * 0.5;
    const offsetY = (viewportH - drawH) * 0.55;
    return { drawW, drawH, offsetX, offsetY };
  }

  function resizeCanvases() {
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [ambientCanvas, sparkleCanvas].forEach((canvas) => {
      canvas.width = Math.floor(viewportW * dpr);
      canvas.height = Math.floor(viewportH * dpr);
      canvas.style.width = `${viewportW}px`;
      canvas.style.height = `${viewportH}px`;
    });

    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sparkleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (snowFlakes.length === 0) {
      initSnow();
    }
  }

  /**
   * Dibuja un halo luminoso orgánico con gradiente radial cálido
   */
  function drawWarmLight(ctx, x, y, radius, intensity, coreColor, midColor, outerColor) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, `rgba(${coreColor}, ${(0.72 * intensity).toFixed(3)})`);
    grad.addColorStop(0.28, `rgba(${midColor}, ${(0.38 * intensity).toFixed(3)})`);
    grad.addColorStop(0.62, `rgba(${outerColor}, ${(0.12 * intensity).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${outerColor}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderAmbient(timeSec, dt) {
    ambientCtx.clearRect(0, 0, viewportW, viewportH);

    const { drawW, drawH, offsetX, offsetY } = getCoverMetrics();
    const baseUnit = Math.min(drawW, drawH);

    // 1. Luces cálidas naturales encendidas (modo aditivo screen)
    ambientCtx.save();
    ambientCtx.globalCompositeOperation = 'screen';

    for (let i = 0; i < LIGHT_POINTS.length; i += 1) {
      const p = LIGHT_POINTS[i];
      const px = offsetX + p.x * drawW;
      const py = offsetY + p.y * drawH;

      // Saltar luces fuera de pantalla
      if (px < -120 || px > viewportW + 120 || py < -120 || py > viewportH + 120) {
        continue;
      }

      const t = timeSec * p.speed + p.phase;
      let intensity = 0.65;
      let radiusScale = 1;

      if (p.type === 'lantern') {
        // Parpadeo orgánico de vela: combinación de ondas suaves y micro-variaciones
        const slowWave = Math.sin(t * 1.3) * 0.14;
        const midFlicker = Math.sin(t * 3.7 + 1.1) * 0.08;
        const microFlicker = Math.sin(t * 7.9 + 0.4) * 0.04;
        intensity = 0.86 + slowWave + midFlicker + microFlicker;
        radiusScale = 0.96 + slowWave * 0.45 + midFlicker * 0.35;

        drawWarmLight(
          ambientCtx,
          px,
          py,
          p.r * baseUnit * radiusScale,
          Math.max(0.45, Math.min(1.15, intensity)),
          '255, 246, 206',
          '255, 190, 74',
          '232, 118, 22'
        );
      } else if (p.type === 'candle') {
        const wave = Math.sin(t * 1.5) * 0.14 + Math.sin(t * 4.3) * 0.06;
        intensity = 0.78 + wave;
        radiusScale = 0.95 + wave * 0.35;

        drawWarmLight(
          ambientCtx,
          px,
          py,
          p.r * baseUnit * radiusScale,
          Math.max(0.4, Math.min(1.08, intensity)),
          '255, 244, 198',
          '255, 186, 72',
          '226, 118, 28'
        );
      } else {
        // Luces navideñas con respiración natural y suave centelleo
        const primary = Math.sin(t * 1.15) * 0.24;
        const secondary = Math.sin(t * 2.6 + p.phase * 1.7) * 0.12;
        const sparklePeak = Math.pow(Math.max(0, Math.sin(t * 0.72 + p.phase)), 8) * 0.28;
        intensity = 0.62 + primary + secondary + sparklePeak;
        radiusScale = 0.9 + primary * 0.26 + sparklePeak * 0.35;

        const core = p.type === 'garland' ? '255, 248, 218' : '255, 242, 194';
        const mid = p.type === 'garland' ? '255, 206, 108' : '255, 194, 78';
        const outer = '235, 134, 34';

        drawWarmLight(
          ambientCtx,
          px,
          py,
          p.r * baseUnit * radiusScale,
          Math.max(0.28, Math.min(1.1, intensity)),
          core,
          mid,
          outer
        );
      }
    }
    ambientCtx.restore();

    // 2. Copos de nieve suaves cayendo naturalmente
    ambientCtx.save();
    for (let i = 0; i < snowFlakes.length; i += 1) {
      const f = snowFlakes[i];
      f.y += f.speedY * dt;
      const swayX = f.x + Math.sin(timeSec * f.driftFreq + f.phase) * f.driftAmp;

      if (f.y > viewportH + 14) {
        snowFlakes[i] = createSnowFlake(false);
        continue;
      }

      const grad = ambientCtx.createRadialGradient(swayX, f.y, 0, swayX, f.y, f.radius * 2.1);
      grad.addColorStop(0, `rgba(255, 250, 242, ${f.alpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255, 245, 230, ${(f.alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 245, 230, 0)');

      ambientCtx.fillStyle = grad;
      ambientCtx.beginPath();
      ambientCtx.arc(swayX, f.y, f.radius * 2.1, 0, Math.PI * 2);
      ambientCtx.fill();
    }
    ambientCtx.restore();
  }

  function renderSparkles(timeSec, dt) {
    sparkleCtx.clearRect(0, 0, viewportW, viewportH);
    if (sparkles.length === 0) return;

    sparkleCtx.save();
    sparkleCtx.globalCompositeOperation = 'screen';

    for (let i = sparkles.length - 1; i >= 0; i -= 1) {
      const s = sparkles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkles.splice(i, 1);
        continue;
      }

      const progress = s.life / s.maxLife;
      s.vx *= Math.pow(0.28, dt);
      s.vy = s.vy * Math.pow(0.45, dt) - 18 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const fade = Math.sin(progress * Math.PI);
      const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 12 + s.twinklePhase);
      const alpha = Math.max(0, Math.min(1, fade * twinkle));
      const glowR = s.size * (2.6 + (1 - progress) * 1.4);

      const grad = sparkleCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
      grad.addColorStop(0, `rgba(255, 252, 235, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(${s.color}, ${(alpha * 0.72).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${s.color}, 0)`);

      sparkleCtx.fillStyle = grad;
      sparkleCtx.beginPath();
      sparkleCtx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
      sparkleCtx.fill();
    }

    sparkleCtx.restore();
  }

  let lastFrameMs = performance.now();
  function animate(nowMs) {
    const dt = Math.min((nowMs - lastFrameMs) / 1000, 0.05);
    lastFrameMs = nowMs;
    const timeSec = nowMs * 0.001;

    renderAmbient(timeSec, dt);
    renderSparkles(timeSec, dt);

    window.requestAnimationFrame(animate);
  }

  /**
   * Desbloquea el video durante el gesto de teclado para mejorar compatibilidad
   * de reproducción automática con sonido en escritorio y móviles.
   */
  function primeVideoPlayback() {
    try {
      giftVideo.muted = true;
      giftVideo.currentTime = 0;
      const playPromise = giftVideo.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            giftVideo.pause();
            giftVideo.currentTime = 0;
            giftVideo.muted = false;
          })
          .catch(() => {
            giftVideo.muted = false;
          });
      }
    } catch (_err) {
      giftVideo.muted = false;
    }
  }

  function showAndPlayVideo() {
    scene.classList.add('is-video-active');
    videoOverlay.classList.add('is-visible');
    videoOverlay.setAttribute('aria-hidden', 'false');
    playFallbackBtn.hidden = true;

    giftVideo.muted = false;
    giftVideo.volume = 1;
    giftVideo.currentTime = 0;

    const playPromise = giftVideo.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
        // Si el navegador bloqueó el audio automático, mostramos botón directo
        playFallbackBtn.hidden = false;
      });
    }
  }

  function triggerUnlock() {
    if (isUnlocked) return;
    isUnlocked = true;

    colorInput.disabled = true;
    colorInput.blur();

    // Preparar el elemento de video dentro del mismo gesto del usuario
    primeVideoPlayback();

    // Iniciar apertura de la caja + ráfaga de destellos ámbar
    scene.classList.add('is-opening');
    window.setTimeout(spawnOpeningBurst, 260);
    window.setTimeout(spawnOpeningBurst, 540);

    openTimeoutId = window.setTimeout(showAndPlayVideo, OPEN_DELAY_MS);
  }

  function resetScene() {
    if (openTimeoutId) {
      window.clearTimeout(openTimeoutId);
      openTimeoutId = null;
    }

    giftVideo.pause();
    giftVideo.currentTime = 0;
    playFallbackBtn.hidden = true;

    videoOverlay.classList.remove('is-visible');
    videoOverlay.setAttribute('aria-hidden', 'true');
    scene.classList.remove('is-video-active', 'is-opening');

    isUnlocked = false;
    colorInput.disabled = false;
    colorInput.value = '';
    window.setTimeout(() => colorInput.focus(), 350);
  }

  // Validación en vivo: con solo ingresar "ambar" (cualquier mayúscula/minúscula/tilde)
  colorInput.addEventListener('input', () => {
    if (isUnlocked) return;
    if (normalizeGuess(colorInput.value) === TARGET_WORD) {
      triggerUnlock();
    }
  });

  // Si el usuario presiona Enter con otra palabra, retroalimentación sutil
  guessForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isUnlocked) return;

    if (normalizeGuess(colorInput.value) === TARGET_WORD) {
      triggerUnlock();
      return;
    }

    guessForm.classList.remove('is-wrong');
    void guessForm.offsetWidth;
    guessForm.classList.add('is-wrong');
  });

  playFallbackBtn.addEventListener('click', () => {
    giftVideo.muted = false;
    giftVideo.volume = 1;
    giftVideo
      .play()
      .then(() => {
        playFallbackBtn.hidden = true;
      })
      .catch(() => {
        // El usuario puede usar los controles nativos del video
      });
  });

  giftVideo.addEventListener('play', () => {
    playFallbackBtn.hidden = true;
  });

  closeVideoBtn.addEventListener('click', resetScene);

  window.addEventListener('resize', resizeCanvases, { passive: true });
  bgImage.addEventListener('load', resizeCanvases);

  resizeCanvases();
  window.requestAnimationFrame(animate);
})();
