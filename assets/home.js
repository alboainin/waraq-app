// The ink line: one stroke that runs under each headline, loops around the words that matter, and carries on
// down the margin to the next one. It is drawn as the page scrolls. With reduced motion it is simply there.
// The loop is the one in the App Store pictures (Scripts/appstore_screenshots/compose/Panel.swift).
document.addEventListener("DOMContentLoaded", () => {
  // "Try the pen" brings the live sheet into view and picks up its pen.
  for (const button of document.querySelectorAll(".try")) {
    button.addEventListener("click", () => {
      const sheet = button.closest(".scene").querySelector("waraq-sheet");
      sheet.scrollIntoView({ block: "center", behavior: window.Waraq.calm.matches ? "auto" : "smooth" });
      sheet.pick?.("pen");
      sheet.querySelector('[data-tool="pen"]')?.focus({ preventScroll: true });
    });
  }

  const main = document.querySelector("main");
  const SVG = "http://www.w3.org/2000/svg";
  const ink = document.createElementNS(SVG, "svg");
  ink.setAttribute("class", "ink");
  ink.setAttribute("aria-hidden", "true");
  main.prepend(ink);

  let legs = [];      // one path per headline: { path, start, length }
  let reach = [];     // [lowest y so far, length so far] along the whole line
  let total = 0, drawn = 0, wanted = 0, frame = 0, before = 0;

  function headlinePoints(heading, index, count, page, mirror) {
    const key = heading.querySelector(".key");
    const box = (key ?? heading).getBoundingClientRect();
    const size = parseFloat(getComputedStyle(heading).fontSize);
    const x = (value) => (mirror ? page.width - value : value);
    // How far the loop stands from the middle of the letters. Arabic reaches further, with dots, tails and tanween.
    const room = mirror
      ? { below: 1.05, above: key?.classList.contains("tall") ? 1 : 0.8, side: 0.44 }
      : { below: 0.92, above: 0.7, side: 0.4 };
    // The key's box holds the letters plus their line gap, so work from its middle.
    const { paddingBottom, lineHeight } = getComputedStyle(heading);
    const middle = (key ? box.top + box.height / 2 : box.bottom - parseFloat(paddingBottom) - parseFloat(lineHeight) / 2) - page.top;
    const line = middle + size * room.below;
    if (!key) return { line, top: Infinity, loop: [] };
    const centre = { x: x(box.left + box.width / 2 - page.left), y: middle + size * (room.below - room.above) / 2 };
    const wide = box.width / 2 + size * room.side, tall = line - centre.y;
    const loop = [];
    const last = index === count - 1 ? 2 * Math.PI + 0.75 : 2 * Math.PI;
    for (let turn = 0; turn <= last; turn += 0.06) {
      const swell = 1 + 0.012 * (Math.sin(turn * 2 + 1) - Math.sin(1));
      const lift = turn > 2 * Math.PI ? (turn - 2 * Math.PI) * size * 0.09 : 0;
      // A little squarer than an ellipse, so the first and last letters have room too.
      const [across, down] = [Math.sin(turn), Math.cos(turn)].map((value) => Math.sign(value) * Math.abs(value) ** 0.76);
      loop.push([centre.x + across * wide * swell, centre.y + down * tall * swell - lift]);
    }
    return { line, top: middle - size * room.above, loop };
  }

  // A corner or a sweep between two points, as short straight steps.
  function curve(points, a, b, c, d) {
    for (let step = 1; step <= 24; step++) {
      const t = step / 24, u = 1 - t;
      points.push([0, 1].map((axis) => u * u * u * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t * t * t * d[axis]));
    }
  }
  // A long straight run with a hand's slight wobble, across (axis 0) or down (axis 1).
  function run(points, to, axis) {
    const from = points.at(-1), length = to[axis] - from[axis], steps = Math.max(Math.round(Math.abs(length) / 14), 2);
    for (let step = 1; step <= steps; step++) {
      const t = step / steps, along = from[axis] + length * t;
      const wobble = (Math.sin(along / 97) * 2.4 + Math.sin(along / 31) * 0.9) * Math.sin(Math.PI * t);
      points.push(axis === 0 ? [along, from[1] + (to[1] - from[1]) * t + wobble] : [from[0] + (to[0] - from[0]) * t + wobble, along]);
    }
  }

  function build() {
    const page = main.getBoundingClientRect();
    if (!page.width) return;
    const language = document.documentElement.dataset.lang ?? "en";
    const mirror = language === "ar";
    const headings = [...document.querySelectorAll(`#${language} .scene :is(h1, h2)`)];
    const content = headings[0].parentElement.getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(headings[0].parentElement).paddingLeft);
    const margin = Math.max(7, content.left - page.left + padding - 44);
    const near = margin, far = page.width - margin, bend = Math.min(54, page.width * 0.07);

    ink.replaceChildren();
    legs = []; reach = []; total = 0;
    let points = [[-20, 0]], lowest = 0;

    headings.forEach((heading, index) => {
      const { line, top, loop } = headlinePoints(heading, index, headings.length, page, mirror);
      const start = points.at(-1);
      if (index === 0) points = [[-20, line]];
      else {
        // Down the far margin to this scene, across the gap above its headline, then in under the words.
        const scene = heading.closest(".scene").getBoundingClientRect().top - page.top;
        const words = heading.getBoundingClientRect().top - page.top;
        const from = scene + (words - scene) * 0.3, to = Math.max(from, Math.min(words - bend * 0.35, top - bend * 0.3)), turn = Math.min(bend, (words - scene) * 0.3);
        const tight = Math.min(bend, (line - to) / 2);
        points = [start];
        run(points, [far, from - turn], 1);
        curve(points, [far, from - turn], [far, from - turn * 0.4], [far - turn * 0.4, from], [far - turn, from]);
        curve(points, points.at(-1), [page.width * 0.6, from], [page.width * 0.4, to], [near + tight, to]);
        curve(points, points.at(-1), [near + tight * 0.4, to], [near, to + tight * 0.4], [near, to + tight]);
        if (line - to > tight * 2 + 20) run(points, [near, line - tight], 1);
        curve(points, points.at(-1), [near, line - tight * 0.4], [near + tight * 0.4, line], [near + tight, line]);
      }
      if (loop.length) { run(points, loop[0], 0); points.push(...loop.slice(1)); }
      if (index < headings.length - 1) {
        run(points, [far - bend, line], 0);
        curve(points, [far - bend, line], [far - bend * 0.4, line], [far, line + bend * 0.4], [far, line + bend]);
      }

      let length = 0;
      points.forEach((point, at) => {
        if (at) length += Math.hypot(point[0] - points[at - 1][0], point[1] - points[at - 1][1]);
        lowest = Math.max(lowest, point[1]);
        reach.push([lowest, total + length]);
      });
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", "M" + points.map(([px, py]) => `${(mirror ? page.width - px : px).toFixed(1)} ${py.toFixed(1)}`).join("L"));
      ink.append(path);
      legs.push({ path, start: total, length });
      total += length;
    });
  }

  function show() {
    for (const { path, start, length } of legs) {
      const part = Math.min(Math.max(drawn - start, 0), length);
      path.style.visibility = part > 0 ? "visible" : "hidden";
      path.style.strokeDasharray = part < length ? `${part} ${length + 10}` : "none";
    }
  }

  // The pen aims for a spot two thirds down the window, and never takes ink back.
  function aim() {
    const eye = innerHeight * 0.7 - main.getBoundingClientRect().top;
    let low = 0, high = reach.length;
    while (low < high) { const mid = (low + high) >> 1; if (reach[mid][0] <= eye) low = mid + 1; else high = mid; }
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    wanted = Math.max(wanted, atEnd ? total : low ? reach[low - 1][1] : 0);
  }
  function draw(now) {
    const seconds = Math.min((now - before) / 1000, 0.05);
    before = now;
    drawn = Math.min(wanted, drawn + Math.max(1500, (wanted - drawn) * 4) * seconds);
    show();
    frame = drawn < wanted ? requestAnimationFrame(draw) : 0;
  }
  function follow() {
    aim();
    if (window.Waraq.calm.matches) { drawn = total; show(); return; }
    if (!frame && drawn < wanted) { before = performance.now(); frame = requestAnimationFrame(draw); }
  }
  function rebuild() {
    const share = total ? drawn / total : 0;
    build();
    drawn = share * total;
    wanted = drawn;
    show();
    follow();
  }

  addEventListener("scroll", follow, { passive: true });
  window.Waraq.calm.addEventListener("change", follow);
  document.addEventListener("waraq:language", () => { total = 0; rebuild(); });
  new ResizeObserver(rebuild).observe(main);
});
