/* Project stats overlay: an analytics card with count-up numbers and an area chart.
 *
 * `real: true`  = number taken from the live product site (Nov 2026).
 * `sample: true` = PLACEHOLDER. Replace with real analytics (Vercel / Plausible / GA) before launch.
 */
const STATS = {
  triggerfy: {
    url: 'triggerfy.xyz', fav: '#f0349e',
    stats: [
      { value: 2847, label: 'DM conversations', delta: '+18.2%', sample: true },
      { value: 684, label: 'Leads captured', delta: '+11.4%', sample: true },
      { value: 1500, label: 'Free DMs / month', delta: 'per plan', flat: true, real: true },
    ],
    chart: { title: 'Visitors', total: '48.6k', sample: true,
      data: [1.9, 2.2, 2.1, 2.6, 2.9, 2.8, 3.4, 3.9, 3.7, 4.6, 5.3, 6.1] },
  },
  courseit: {
    url: 'courseit.xyz', fav: '#4b5e1e',
    stats: [
      { value: 3500, suffix: '+', label: 'Learners', delta: 'all time', flat: true, real: true },
      { value: 408, label: 'Courses built', delta: 'all time', flat: true, real: true },
      { value: 38000, suffix: '+', label: 'Quiz questions', delta: 'all time', flat: true, real: true },
    ],
    chart: { title: 'New learners', total: '3.5k', sample: true,
      data: [0.04, 0.06, 0.09, 0.12, 0.15, 0.19, 0.24, 0.29, 0.34, 0.41, 0.52, 0.61] },
  },
  swatchd: {
    url: 'swatchd.xyz', fav: '#7a1631',
    stats: [
      { value: 8200, suffix: '+', label: 'Shades matched', delta: 'in index', flat: true, real: true },
      { value: 62, label: 'Brands', delta: 'in index', flat: true, real: true },
      { value: 84, suffix: '%', label: 'Top saving on a dupe', delta: 'Ruby Woo', flat: true, real: true },
    ],
    chart: { title: 'Searches', total: '31.2k', sample: true,
      data: [0.6, 0.8, 0.9, 1.3, 1.5, 1.4, 2.0, 2.4, 2.9, 3.3, 4.2, 5.1] },
  },
};
const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('en-IN');
const k = (v) => (v >= 1 ? `${+v.toFixed(1)}k` : `${Math.round(v * 1000)}`);

// Smooth path through points (Catmull-Rom converted to cubic Bezier).
function smooth(pts) {
  let d = `M${pts[0][0]},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1].toFixed(1)}`;
  }
  return d;
}

function chartSVG(key, chart) {
  const W = 460, H = 150, L = 30, R = 6, T = 8, B = 20;
  const n = chart.data.length;
  const rawMax = Math.max(...chart.data);
  const step = rawMax >= 4 ? 2 : rawMax >= 2 ? 1 : rawMax >= 0.4 ? 0.2 : 0.1;
  const ticks = Math.ceil(rawMax / step - 1e-9);
  const max = ticks * step;
  const x = (i) => L + ((W - L - R) * i) / (n - 1);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const pts = chart.data.map((v, i) => [+x(i).toFixed(1), y(v)]);
  const line = smooth(pts);
  const area = `${line} L${x(n - 1)},${H - B} L${x(0)},${H - B} Z`;
  let grid = '';
  for (let t = 0; t <= ticks; t++) {
    const v = t * step;
    grid += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
            `<text class="ylab" x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${k(v)}</text>`;
  }
  const xl = MONTHS.map((m, i) => (i % 2 === 1 ? `<text class="xlab" x="${x(i)}" y="${H - 4}" text-anchor="middle">${m}</text>` : '')).join('');
  const id = `g-${key}`;
  const [ex, ey] = pts[n - 1];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${chart.title} over the last 12 months">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4a45ff" stop-opacity=".22"/><stop offset="100%" stop-color="#4a45ff" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}${xl}
    <path class="area" d="${area}" fill="url(#${id})"/>
    <path class="curve" d="${line}"/>
    <circle class="end" cx="${ex}" cy="${ey.toFixed(1)}" r="4"/>
  </svg>`;
}

function build(el, key) {
  const d = STATS[key];
  el.innerHTML = `
    <div class="stats__head">
      <span class="stats__site"><span class="stats__fav" style="--fav:${d.fav}"></span>${d.url}</span>
      <span class="stats__live"><i></i>Live</span>
      <span class="stats__range">Last 12 months</span>
    </div>
    <div class="stats__row">${d.stats.map((s) => `
      <div class="stat">
        <span class="stat__l">${s.label}</span>
        <span class="stat__n" data-to="${s.value}" data-suffix="${s.suffix || ''}">0</span>
        <span class="stat__d${s.flat ? ' is-flat' : ''}">${s.flat ? s.delta : '↑ ' + s.delta}</span>
      </div>`).join('')}
    </div>
    <div class="chart">
      <div class="chart__top"><span>${d.chart.title} · <b>${d.chart.total}</b></span>${d.chart.sample ? '<span class="chart__note">Sample data</span>' : ''}</div>
      ${chartSVG(key, d.chart)}
    </div>`;
  const curve = el.querySelector('.curve');
  const len = curve.getTotalLength();
  curve.style.strokeDasharray = len;
  curve.style.strokeDashoffset = len;
  curve.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.3,.7,.2,1) .15s';
  return curve;
}

function countUp(node, to, suffix) {
  if (reduce) { node.textContent = fmt(to) + suffix; return; }
  const start = performance.now(), dur = 1100;
  cancelAnimationFrame(node._raf);
  const tick = (t) => {
    const p = Math.min(1, (t - start) / dur);
    node.textContent = fmt(to * (1 - Math.pow(1 - p, 3))) + suffix;
    if (p < 1) node._raf = requestAnimationFrame(tick);
  };
  node._raf = requestAnimationFrame(tick);
}

document.querySelectorAll('.project').forEach((project) => {
  const media = project.querySelector('.project__media');
  if (!media) return;
  const panel = media.querySelector('.stats');
  const curve = build(panel, media.dataset.stats);

  const show = () => {
    if (project.classList.contains('is-live')) return;
    project.classList.add('is-live');
    curve.style.strokeDashoffset = 0;
    panel.querySelectorAll('.stat__n').forEach((n) => countUp(n, +n.dataset.to, n.dataset.suffix));
  };
  const hide = () => {
    project.classList.remove('is-live');
    curve.style.strokeDashoffset = curve.style.strokeDasharray;
    panel.querySelectorAll('.stat__n').forEach((n) => { cancelAnimationFrame(n._raf); n.textContent = '0'; });
  };

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    project.addEventListener('mouseenter', show);
    project.addEventListener('mouseleave', hide);
    project.addEventListener('focusin', show);
    project.addEventListener('focusout', (e) => { if (!project.contains(e.relatedTarget)) hide(); });
  } else {
    new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => { if (en.isIntersecting) { show(); obs.disconnect(); } });
    }, { threshold: 0.2 }).observe(panel);
  }
});
