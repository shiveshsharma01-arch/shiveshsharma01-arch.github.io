const stage = document.querySelector('.stage');
const journey = document.querySelector('.journey');
const portrait = stage.querySelector('.portrait');
const intro = stage.querySelector('.intro');
const caption = stage.querySelector('.caption');
const moon = stage.querySelector('.moon');
const finding = stage.querySelector('.finding');
const canvas = stage.querySelector('canvas');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 660px)');
const narrow = matchMedia('(max-width: 760px)');
let width, height, pixelRatio, pending;
let pointerX = 0;
let pointerY = 0;
let seed = 1234;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function ramp(x, start, end) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Stable particle coordinates let reverse scrolling retrace the same paths.
const dust = Array.from({length: 17500}, () => {
  const angle = random() * Math.PI * 2;
  const radius = Math.sqrt(1 - random() ** 2);
  return {
    x: random(), depth: random(), scatter: (random() + random() + random() - 1.5),
    dx: Math.cos(angle) * radius, dy: Math.sin(angle) * radius,
    size: .5 + random() ** 3 * 1.3
  };
});
const stars = Array.from({length: 510}, () => ({
  x: random(), y: random(), size: .4 + random() ** 5 * 1.5
}));

function draw() {
  pending = false;
  const compact = narrow.matches;
  const progress = motion.matches
    ? Math.min(1, Math.max(0, -journey.getBoundingClientRect().top / (journey.offsetHeight - height)))
    : 0;
  const departure = ramp(progress, .015, .45);
  const gather = ramp(progress, .16, .84);
  const reveal = ramp(progress, .35, .62);
  const moonRise = (1 - gather) * height * .43;
  const diameter = moon.offsetWidth;
  const centerX = compact ? width / 2 : width * 1.02 - diameter / 2;
  const centerY = moon.offsetTop + moonRise;
  portrait.style.transform = 'translate(' + pointerX * 7 + 'px,' + (pointerY * 5 - departure * height * .24) + 'px) scale(' + (1 + departure * .24) + ')';
  portrait.style.opacity = 1 - departure;
  caption.style.opacity = 1 - departure;
  intro.style.transform = 'translateY(' + (-departure * 100) + 'px)';
  intro.style.opacity = 1 - ramp(progress, .01, .35);
  intro.inert = progress > .34;
  finding.style.opacity = reveal;
  finding.style.transform = 'translateY(' + ((1 - reveal) * 70) + 'px)';
  moon.style.opacity = ramp(progress, .41, .90) * .9;
  moon.style.transform = 'translateY(' + moonRise + 'px)';
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#cfdefb';
  for (const star of stars) {
    ctx.globalAlpha = .12 + star.size * .24;
    const x = width * star.x + pointerX * star.size * 11;
    const y = (height * (1 + star.y) - progress * star.size * 82 + pointerY * star.size * 7) % height;
    ctx.fillRect(x, y, star.size, star.size);
  }
  ctx.fillStyle = '#f2f5ff';
  const density = compact ? 7400 : dust.length;
  const level = compact ? (height < 740 ? .44 : .50) : .805;
  const light = 1 - ramp(progress, .69, .97);
  if (!light) return;
  for (let i = 0; i < density; i++) {
    const dot = dust[i];
    const phase = dot.x * 5.9 + dot.depth * 2 + progress * 7;
    const ridge = Math.sin(phase) * .048 + Math.cos(dot.x * 9 - dot.depth * 4) * .036;
    const waveY = height * (level + ridge + dot.scatter * (.025 + .11 * dot.depth ** 4));
    const t = ramp(gather, dot.depth * .27, .72 + dot.depth * .28);
    const x = (width * dot.x + pointerX * dot.depth * 14) * (1 - t) + (centerX + dot.dx * diameter * .45) * t;
    const y = (waveY + pointerY * dot.depth * 11) * (1 - t) + (centerY + dot.dy * diameter * .45) * t
      - Math.sin(t * Math.PI) * height * (.17 + dot.scatter * .16);
    const fade = compact ? .55 : .2 + .8 * ramp(dot.x, .22, .55);
    ctx.globalAlpha = light * (.25 + .52 * dot.depth) * (fade + (1 - fade) * t);
    ctx.fillRect(x, y, dot.size, dot.size);
  }
}
function queueDraw() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(draw);
}
function resize() {
  document.body.classList.toggle('moving', motion.matches);
  width = stage.clientWidth;
  height = stage.clientHeight;
  pixelRatio = Math.min(devicePixelRatio, 2);
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  pointerX = pointerY = 0;
  queueDraw();
}
stage.addEventListener('pointermove', event => {
  if (!motion.matches || event.pointerType !== 'mouse') return;
  pointerX = event.clientX / width - .5;
  pointerY = event.clientY / height - .5;
  queueDraw();
});
window.addEventListener('scroll', () => {
  if (motion.matches && window.scrollY < journey.offsetHeight + height) queueDraw();
}, {passive: true});
window.addEventListener('resize', resize);
motion.addEventListener('change', resize);
resize();

