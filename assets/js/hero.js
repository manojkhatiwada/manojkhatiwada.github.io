// Homepage hero: points gather into an illustrated portrait and, on scroll, break apart into a chart
// of 1,200 dots against 50, one dot per second. Needs WebGL, Three.js and GSAP; if anything
// is missing, the page drops the "live" class and shows the picture and plain CSS bars.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('live')) return;
  const fallBack = () => { root.classList.remove('live'); window.ScrollTrigger?.refresh(); };
  if (!window.THREE || !window.gsap || !window.ScrollTrigger) return fallBack();

  const stage = document.querySelector('.stage');
  const pin = stage.querySelector('.pin');
  const canvas = stage.querySelector('canvas');
  const slot = stage.querySelector('.slot');
  const bars = [...stage.querySelectorAll('.race i')]; // before, after
  const SECONDS = [1200, 50];
  const FOV = 35;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  } catch { return fallBack(); }

  const image = new Image();
  image.onerror = fallBack;
  image.onload = () => start(readPoints(image));
  image.src = 'assets/img/portrait-points.png';

  // Left half: the picture's colours. Right half: red = depth, blue = how likely a point is kept.
  function readPoints(img) {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const cols = c.width / 2;
    const points = [];
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * c.width + x) * 4;
        const extra = i + cols * 4;
        if (data[extra + 2] / 255 <= Math.random()) continue;
        points.push([x / cols - 0.5, 0.5 - y / c.height, data[extra] / 255, data[i], data[i + 1], data[i + 2]]);
      }
    }
    return { points, cols, rows: c.height };
  }

  function start({ points, cols, rows }) {
    const n = points.length;
    const portrait = new Float32Array(n * 3);
    const chart = new Float32Array(n * 2);
    const traits = new Float32Array(n * 2); // random, belongs to the "after" bar
    const tint = new Uint8Array(n * 3);
    const total = SECONDS[0] + SECONDS[1];
    const dot = new Uint16Array(n);
    points.forEach(([x, y, z, ...rgb], i) => {
      portrait.set([x, y, z], i * 3);
      tint.set(rgb, i * 3);
      dot[i] = i < total ? i : Math.floor(Math.random() * total);
    });
    for (let i = n - 1; i > 0; i--) { // shuffle so neighbours scatter to different dots
      const j = Math.floor(Math.random() * (i + 1));
      [dot[i], dot[j]] = [dot[j], dot[i]];
    }
    for (let i = 0; i < n; i++) traits.set([Math.random(), dot[i] >= SECONDS[0] ? 1 : 0], i * 2);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(portrait, 3));
    geometry.setAttribute('chart', new THREE.BufferAttribute(chart, 2));
    geometry.setAttribute('traits', new THREE.BufferAttribute(traits, 2));
    geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3, true));

    const uniforms = {
      uMix: { value: 0 }, uIn: { value: 0.3 },
      uCenter: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() },
      uCell: { value: 1 }, uDot: { value: 1 }, uView: { value: 1 }, uRatio: { value: 1 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      vertexShader: `
        attribute vec2 chart, traits; attribute vec3 tint;
        uniform float uMix, uIn, uCell, uDot, uView, uRatio;
        uniform vec2 uCenter, uSize;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float seed = traits.x;
          float t = smoothstep(seed * 0.4, seed * 0.4 + 0.6, uMix);
          float arrive = smoothstep(seed * 0.5, seed * 0.5 + 0.5, uIn);

          // Flat while it is a portrait, so the face is never distorted; depth opens up in flight.
          float flight = max(sin(t * 3.14159), 1.0 - arrive);
          vec3 p = vec3(position.xy * uSize + uCenter, (position.z - 0.5) * uSize.x * 0.5 * flight);

          vec3 burst = vec3(sin(seed * 91.7), cos(seed * 47.3), sin(seed * 23.1)) * uSize.x;
          p += burst * (1.0 - arrive) * 1.4;

          vec3 q = mix(p, vec3(chart, 0.0), t);
          q += burst * sin(t * 3.14159) * 0.35;

          vec4 view = modelViewMatrix * vec4(q, 1.0);
          gl_Position = projectionMatrix * view;
          float size = mix(uCell * 1.75, uDot, t);
          gl_PointSize = max(1.0, size * uRatio * uView / -view.z);

          vec3 bar = mix(vec3(0.48, 0.55, 0.64), vec3(0.30, 0.52, 1.0), traits.y);
          vColor = mix(tint, bar, t);
          vAlpha = arrive;
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.38, d));
        }`,
    });
    const scene = new THREE.Scene();
    const cloud = new THREE.Points(geometry, material);
    cloud.frustumCulled = false;
    scene.add(cloud);
    const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);

    // One world unit is one CSS pixel at z = 0, so points can be laid over page elements.
    let width, height;
    const toWorld = (x, y) => [x - width / 2, height / 2 - y];
    function layout() {
      const frame = pin.getBoundingClientRect();
      width = frame.width; height = frame.height;
      const ratio = Math.min(devicePixelRatio, 2);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const distance = height / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.aspect = width / height;
      camera.position.z = distance;
      camera.updateProjectionMatrix();

      const s = slot.getBoundingClientRect();
      const h = Math.min(s.height, (s.width * rows) / cols);
      uniforms.uSize.value.set((h * cols) / rows, h);
      uniforms.uCenter.value.set(...toWorld(s.left - frame.left + s.width / 2, s.bottom - frame.top - h / 2));
      uniforms.uCell.value = h / rows;
      uniforms.uView.value = distance;
      uniforms.uRatio.value = ratio;

      const boxes = bars.map((b) => b.getBoundingClientRect());
      const perColumn = Number(getComputedStyle(stage).getPropertyValue('--dots'));
      const pitch = boxes[0].height / perColumn;
      uniforms.uDot.value = pitch * 0.74;
      for (let i = 0; i < n; i++) {
        const after = dot[i] >= SECONDS[0];
        const k = after ? dot[i] - SECONDS[0] : dot[i];
        const box = boxes[after ? 1 : 0];
        chart.set(toWorld(
          box.left - frame.left + (Math.floor(k / perColumn) + 0.5) * pitch,
          box.top - frame.top + ((k % perColumn) + 0.5) * pitch,
        ), i * 2);
      }
      geometry.attributes.chart.needsUpdate = true;
    }
    layout();
    new ResizeObserver(layout).observe(pin);
    document.fonts?.ready.then(layout);

    const frame = () => renderer.render(scene, camera);
    new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(frame);
      if (entry.isIntersecting) gsap.ticker.add(frame);
    }).observe(stage);

    // Once the points have gathered, the sharp picture takes over until scrolling starts.
    gsap.timeline()
      .to(uniforms.uIn, { value: 1, duration: 1.6, ease: 'power2.out' })
      .to('.slot img', { opacity: 1, duration: 0.5 }, 1.2);
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: stage, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
      .to('.slot', { opacity: 0, duration: 0.05 }, 0.05)
      .to('.intro', { autoAlpha: 0, duration: 0.18 }, 0.06)
      .to(uniforms.uMix, { value: 1, duration: 0.55 }, 0.1)
      .to('.result', { opacity: 1, duration: 0.15 }, 0.5)
      .to({}, { duration: 0.3 }, 0.7);
    stage.classList.add('ready');
  }
})();
