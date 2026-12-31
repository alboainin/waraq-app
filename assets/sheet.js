/* <waraq-sheet lang="en|ar">: a sheet of paper you can write on, where Waraq draws a sample lesson.
   Everything is drawn here, in the browser: no network, no AI, nothing stored. */
(() => {
"use strict";

/* ---------- Handwriting ---------- */

// Waraq's own pen strokes, printed by Scripts/export_site_handwriting.py: [advance, [x, y, …], …] in hundredths.
const GLYPHS = {"f":[44,[44,10,34,3,22,12,18,44,16,98,13,118],[4,44,38,42]],"x":[56,[10,42,28,70,48,98],[48,42,28,70,8,98]],"h":[62,[12,4,10,58,10,99],[11,60,26,40,44,41,52,58,52,98,58,96]],"l":[28,[14,4,13,58,14,95,22,99]],"i":[28,[14,42,13,74,14,98],[14,20,15,24]],"m":[88,[8,42,8,99],[9,56,22,39,38,42,44,58,44,98],[45,56,58,39,74,42,80,58,80,98]],"w":[78,[6,42,16,84,24,98,36,64,42,52,50,84,58,98,68,70,74,42]],"o":[60,[32,39,13,48,8,72,16,94,34,99,50,90,54,66,46,44,30,39]],"s":[52,[44,46,30,38,13,44,12,58,28,68,44,78,44,92,28,99,10,93]],"e":[58,[10,68,36,66,52,58,46,42,28,38,11,50,8,76,18,96,40,99,54,90]],"a":[64,[52,50,38,38,16,44,8,70,16,96,38,98,52,76],[54,42,51,76,55,99,62,96]],"p":[62,[12,40,10,96,9,132],[12,52,28,39,48,44,54,68,46,94,24,99,11,88]],"n":[60,[10,42,10,99],[11,56,26,39,44,42,51,58,51,98]],"t":[42,[20,14,18,64,20,94,32,99,40,94],[6,42,36,40]],"y":[56,[10,42,20,72,30,96],[50,42,34,86,20,122,8,132]],"0":[62,[34,8,14,22,9,54,15,86,32,99,50,86,55,52,48,20,32,8]],"1":[44,[8,28,24,8,24,98],[9,98,38,97]],"2":[60,[10,24,24,8,44,10,52,28,42,54,22,78,9,98,54,97]],"3":[60,[12,16,30,7,48,16,48,36,28,49,48,60,52,80,38,97,16,98,8,90]],"4":[64,[46,8,24,44,8,70,58,68],[46,8,44,99]],"5":[60,[50,8,16,9,13,46,34,40,52,52,54,76,40,96,18,98,9,88]],"6":[60,[48,12,32,8,14,28,9,64,16,92,36,99,52,84,50,60,32,48,12,62]],"7":[58,[8,9,52,8,36,52,22,99]],"8":[62,[32,48,14,36,14,18,32,8,48,18,48,36,32,48,11,64,12,86,32,99,52,86,52,64,32,48]],"9":[60,[50,38,36,54,18,52,10,34,16,14,36,8,50,22,50,64,40,92,20,99]],"(":[38,[30,4,14,28,10,56,16,84,30,106]],")":[38,[8,4,24,28,28,56,22,84,8,106]],"=":[64,[10,44,54,43],[10,66,54,65]],"+":[64,[10,56,54,55],[32,34,32,78]],"-":[56,[10,56,46,55]],"?":[56,[12,22,26,8,44,14,46,34,30,52,26,70],[26,90,27,94]],"'":[28,[18,2,10,34]],"²":[42,[6,12,16,2,30,4,34,16,20,34,6,48,36,47]],"→":[82,[8,56,72,55],[54,38,74,55,54,72]]};
// «كيف؟؟» written for this page, one pen stroke per list, in the same units.
const KAYFA = [
  [286, 14, 250, 34, 238, 46, 252, 64, 264, 84, 254, 98, 232, 100, 212, 98, 204, 88, 201, 74, 198, 90, 188, 99, 170, 100, 154, 95, 146, 82, 150, 68, 160, 64, 168, 74, 165, 90, 150, 100, 122, 104, 98, 101, 90, 88],
  [205, 118, 206, 122], [190, 119, 191, 123], [157, 42, 158, 46],
  [70, 26, 56, 10, 38, 16, 36, 36, 50, 54, 54, 70], [54, 91, 53, 95],
  [28, 26, 14, 10, -4, 16, -6, 36, 8, 54, 12, 70], [12, 91, 11, 95],
];

// «الميل», the slope, in the same way.
const MAYL = [
  [168, 18, 167, 60, 166, 99],
  [150, 10, 149, 60, 146, 92, 136, 100, 124, 96, 115, 84, 106, 90, 110, 101, 120, 102, 102, 100, 90, 95, 85, 76, 81, 95, 68, 100, 58, 94, 52, 60, 50, 10, 49, 60, 46, 104, 34, 124, 18, 122, 8, 102],
  [90, 120, 91, 124], [75, 121, 76, 125],
];

/** The app's smoothing: a centripetal Catmull-Rom curve through the points, as a dense polyline. */
function smooth(points) {
  if (points.length < 3) return points;
  const out = [points[0]];
  const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1], p0 = points[i - 1] || p1, p3 = points[i + 2] || p2;
    const length = distance(p1, p2);
    if (length < 1e-4) continue;
    const t1 = Math.sqrt(distance(p0, p1)), t2 = Math.sqrt(length), t3 = Math.sqrt(distance(p2, p3));
    const control = (axis, a, b, c, ta, tb) => tb * ((b[axis] - a[axis]) / ta - (c[axis] - a[axis]) / (ta + tb) + (c[axis] - b[axis]) / tb) / 3;
    const c1 = [0, 1].map((k) => p1[k] + (t1 > 0.01 ? control(k, p0, p1, p2, t1, t2) : (p2[k] - p1[k]) / 6));
    const c2 = [0, 1].map((k) => p2[k] - (t3 > 0.01 ? t2 * ((p2[k] - p1[k]) / t2 - (p3[k] - p1[k]) / (t2 + t3) + (p3[k] - p2[k]) / t3) / 3 : (p2[k] - p1[k]) / 6));
    const steps = Math.max(3, Math.min(14, Math.ceil(length / 3)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push([0, 1].map((k) => u * u * u * p1[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p2[k]));
    }
  }
  return out;
}

/** A row of handwriting. y is the middle of the line, as in the app's maths layout. */
function write(text, x, y, size, slant = 0.08) {
  const lines = [];
  let cursor = x;
  [...text].forEach((character, index) => {
    if (character === " ") { cursor += size * 0.3; return; }
    const [advance, ...strokes] = GLYPHS[character];
    // The app's small wobble, so no two letters sit exactly alike.
    const drift = Math.sin(index * 12.9898 + text.length * 78.233) * size * 0.012;
    for (const stroke of strokes) {
      const points = [];
      for (let i = 0; i < stroke.length; i += 2) {
        const gx = stroke[i] / 100, gy = stroke[i + 1] / 100;
        points.push([cursor + (gx + (1 - gy) * slant) * size, y + (gy - 0.56) * size + drift]);
      }
      lines.push(smooth(points));
    }
    cursor += advance / 100 * size * 0.95;
  });
  return { lines, end: cursor };
}

function writeWord(word, x, y, size) {
  const lines = word.map((stroke) => {
    const points = [];
    for (let i = 0; i < stroke.length; i += 2) points.push([x + (stroke[i] + 6) / 100 * size, y + (stroke[i + 1] / 100 - 0.56) * size]);
    return smooth(points);
  });
  return { lines, end: x + (Math.max(...word.flat()) + 6) / 100 * size };
}

/** Lays out "= lim[h→0] {(x+h)²−x²|h}" from a small list of parts: text, ["lim"], ["frac", top, bottom] or a number for extra space. */
function formula(parts, x, y, size) {
  const lines = [];
  const add = (row) => { lines.push(...row.lines); return row.end; };
  let cursor = x;
  const marks = [];
  for (const part of parts) {
    if (typeof part === "number") cursor += part * size;
    else if (typeof part === "string") {
      marks.push(cursor);
      cursor = add(write(part, cursor, y, size)) + size * 0.3;
    } else if (part[0] === "lim") {
      const end = add(write("lim", cursor, y, size));
      const small = size * 0.56, width = write("h→0", 0, 0, small).end;
      add(write("h→0", (cursor + end - width) / 2, y + size * 0.86, small));
      cursor = Math.max(end, cursor + width) + size * 0.24;
    } else {
      const small = size * 0.88;
      const top = write(part[1], 0, 0, small).end, bottom = write(part[2], 0, 0, small).end;
      const width = Math.max(top, bottom) + size * 0.3;
      add(write(part[1], cursor + (width - top) / 2, y - size * 0.72, small));
      lines.push(smooth([[cursor, y + 0.5], [cursor + width * 0.35, y - 0.6], [cursor + width * 0.72, y + 0.5], [cursor + width, y - 0.4]]));
      add(write(part[2], cursor + (width - bottom) / 2, y + size * 0.72, small));
      cursor += width + size * 0.3;
    }
  }
  return { lines, end: cursor, marks, y };
}

function loop(cx, cy, rx, ry, from, turns) {
  const points = [];
  for (let i = 0; i <= 26; i++) {
    const a = (from + turns * i / 26) * Math.PI * 2, wobble = 1 + 0.035 * Math.sin(i * 1.7);
    points.push([cx + rx * wobble * Math.cos(a), cy + ry * wobble * Math.sin(a)]);
  }
  return smooth(points);
}

/* ---------- The lesson ---------- */

// Based on the offline derivatives lesson in the app (DemoCalculusLesson.swift, DemoArabicLesson.swift).
// {…} marks maths, which always reads left to right.
const COPY = {
  en: {
    steps: [
      "Stuck on {2x}? Circle it.",
      "The derivative is the slope at one exact point. At {x = 1}, the slope is 2.",
      "Why? Take a second point, a gap {h} away, and find the slope of the line through both.",
      "Now shrink {h} toward zero. The line settles onto the tangent.",
      "Expand the square, cancel {h}, and {2x} is what’s left. At {x = 1} that gives 2.",
    ],
    alt: "A handwritten page. A student wrote f(x) = x², and beside the derivative, 2x, the question how. ",
    note: "Sample lesson, not live AI. What you write stays on this page.", done: "Done writing",
    play: "Play", pause: "Pause", prev: "Previous step", next: "Next step", replay: "Replay the lesson",
    player: "Lesson", tray: "Pens", pen: "Pen", marker: "Highlighter", eraser: "Eraser",
    colours: ["Graphite ink", "Purple ink", "Terracotta ink", "Honey ink"], undo: "Undo", clear: "Clear your writing",
    step: (n, all) => `Step ${n} of ${all}`,
  },
  ar: {
    steps: [
      "وقفت عند {2x}؟ حوّط عليها.",
      "المشتقة هي ميل المنحنى عند نقطة وحدة. عند {x = 1} الميل يساوي 2.",
      "ليش؟ خذ نقطة ثانية تبعد عنها {h}، واحسب ميل الخط اللي يمر فيهم.",
      "الحين صغّر {h} لين تقرّب من الصفر، والخط ينطبق على المماس.",
      "فك التربيع واختصر {h}، ويبقى لك {2x}. وعند {x = 1} يطلع 2.",
    ],
    alt: "صفحة بخط اليد. كتب طالب الدالة f(x) = x²، وكتب «كيف؟؟» بجانب مشتقتها 2x. ",
    note: "درس تجريبي، مو رد مباشر من الذكاء الاصطناعي. واللي تكتبه يبقى في هالصفحة.", done: "خلصت الكتابة",
    play: "تشغيل", pause: "إيقاف مؤقت", prev: "الخطوة السابقة", next: "الخطوة التالية", replay: "إعادة الدرس",
    player: "الدرس", tray: "الأقلام", pen: "قلم", marker: "قلم تظليل", eraser: "ممحاة",
    colours: ["حبر رصاصي", "حبر بنفسجي", "حبر طيني", "حبر عسلي"], undo: "تراجع", clear: "امسح كتابتك",
    step: (n, all) => `الخطوة ${n} من ${all}`,
  },
};

// Page sizes are whole numbers of dots, and the graph sits on the dots, as it does in the app.
const WIDE = { width: 1012, height: 616, dot: 22 };
const TALL = { width: 396, height: 630, dot: 18 };

/** Every stroke of the lesson, for one page shape and language: a list of steps, each a list of things to draw. */
function compose(tall, arabic) {
  const steps = [];
  let items;
  const step = (hold) => { items = []; steps.push({ items, hold }); };
  const ink = (lines, colour, width, options = {}) => items.push(measure({ lines, colour, width, ...options }));
  const size = tall ? 23 : 32, pen = size * 0.082;

  // The student's own page is there from the start. Then the lasso goes around the question.
  step(0.2);
  const ask = (x) => {
    const derivative = formula(["f'(x) =", 0.36, "2x"], x, tall ? 86 : 62, size);
    const tip = derivative.end, tail = tip + size * 1.5, word = tail + size * 0.3;
    return { derivative, tip, tail, how: arabic ? writeWord(KAYFA, word, derivative.y, size * 0.82) : write("how??", word, derivative.y, size * 0.94) };
  };
  // Arabic starts from the right, so there the question sits at the right edge.
  const middle = tall ? 86 : 62, start = arabic ? (tall ? TALL.width - 34 : WIDE.width - 62) - ask(0).how.end : (tall ? 26 : 330);
  const { derivative, tip, tail, how } = ask(start);
  const still = { gap: 0, seconds: 0.001, still: true };
  ink(write("f(x) = x²", tall ? start : start - 264, tall ? 40 : 62, size).lines, "ink", pen, still);
  ink(derivative.lines, "ink", pen, still);
  ink([smooth([[tail, middle - 2], [tip + size * 0.7, middle + 3], [tip, middle + 1]]),
    smooth([[tip + size * 0.32, middle - size * 0.2], [tip, middle + 1], [tip + size * 0.34, middle + size * 0.24]])], "clay", pen * 0.9, still);
  ink(how.lines, "clay", pen, still);
  const left = derivative.marks[1] - size * 0.3, right = how.end + size * 0.36;
  ink([loop((left + right) / 2, middle + 2, (right - left) / 2, size * (tall ? 0.9 : 1.1), 0.62, 1.02)], "accent", 2, { dash: true, seconds: 1, gap: 0.3 });

  // The parabola.
  const plot = tall
    ? { x: 144, y: 378, ux: 54, uy: 36, top: 132, left: 18, right: 342, max: 2.42, h: 1.2, bottom: 402 }
    : { x: arabic ? 748 : 198, y: 528, ux: 66, uy: 44, top: 132, left: arabic ? 594 : 44, right: arabic ? 968 : 418, max: 2.9, h: 1.5, bottom: 560 };
  const at = (x, y) => [plot.x + x * plot.ux, plot.y - y * plot.uy];
  const curve = (from, to) => { const p = []; for (let i = 0; i <= 60; i++) { const x = from + (to - from) * i / 60; p.push(at(x, x * x)); } return p; };
  const line = (...points) => points;
  step(2.2);
  const head = tall ? 6 : 8;
  const axes = [line([plot.left, plot.y], [plot.right, plot.y]), line([plot.right - head, plot.y - head * 0.7], [plot.right, plot.y], [plot.right - head, plot.y + head * 0.7]),
    line([plot.x, plot.bottom], [plot.x, plot.top]), line([plot.x - head * 0.7, plot.top + head], [plot.x, plot.top], [plot.x + head * 0.7, plot.top + head])];
  for (const x of [-2, -1, 1, 2, 3]) {
    const label = String(x), tick = tall ? 11 : 13;
    axes.push(line([plot.x + x * plot.ux, plot.y - 4], [plot.x + x * plot.ux, plot.y + 4]));
    axes.push(...write(label, plot.x + x * plot.ux - write(label, 0, 0, tick).end / 2, plot.y + (tall ? 15 : 18), tick).lines);
  }
  ink(axes, "muted", 1.5, { seconds: 0.5, gap: 0 });
  const from = tall ? -2.3 : -2.25;
  ink([curve(from, plot.max)], "accent", tall ? 2.8 : 3.4, { seconds: 0.9 });
  const touch = at(1, 1), tangent = [at(0.25, -0.5), at(tall ? 2.6 : 3.05, tall ? 4.2 : 5.1)];
  ink([tangent], "clay", tall ? 2.6 : 3.2, { seconds: 0.6 });
  items.push({ gap: 0, seconds: 0.15, draw: (ctx, colours, p) => dot(ctx, touch, (tall ? 4.6 : 5.8) * p, colours.clay) });
  const noteSize = tall ? 17 : 23, noteX = touch[0] + (tall ? 36 : 46), noteY = touch[1] + (tall ? 18 : 22);
  ink([smooth([[noteX - 5, noteY], [touch[0] + (tall ? 18 : 24), noteY - 2], [touch[0] + 7, touch[1] + 9]]),
    line([touch[0] + 8, touch[1] + 17], [touch[0] + 7, touch[1] + 9], [touch[0] + 15, touch[1] + 11])], "clay", 2, { seconds: 0.25 });
  const two = write("2 =", noteX, noteY, noteSize);
  const slope = arabic ? [...two.lines, ...writeWord(MAYL, two.end + noteSize * 0.25, noteY - 1, noteSize * 0.86).lines] : write("slope = 2", noteX, noteY, noteSize).lines;
  ink(slope, "clay", noteSize * 0.09, { seconds: 0.6 });
  const name = tall ? 17 : 22, end = at(plot.max, plot.max ** 2), begin = at(from, from ** 2);
  ink(write("f(x) = x²", tall ? end[0] + 9 : begin[0] - 10, tall ? end[1] + 6 : begin[1] - 26, name).lines, "accent", name * 0.085, { gap: 0.3 });

  // A second point, a gap h away, and the line through both. As h shrinks it settles onto the tangent.
  const secant = (ctx, colours, h, shown) => {
    const steep = 2 + h, y = (x) => 1 + steep * (x - 1), q = at(1 + h, (1 + h) ** 2), corner = at(1 + h, 1);
    const low = 1 - 1.5 / steep, high = Math.min(plot.max + 0.15, 1 + (tall ? 5.2 : 7.4) / steep);
    if (h < 0.02) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, h * 2.5);
    ctx.strokeStyle = colours.muted; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(...touch); ctx.lineTo(...corner); ctx.lineTo(...q); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = Math.max(0, Math.min(1, (h - 0.35) * 4));
    stroke(ctx, write("h", (touch[0] + corner[0]) / 2, touch[1] - (tall ? 11 : 15), tall ? 16 : 21).lines, colours.ink, tall ? 1.5 : 1.9);
    ctx.globalAlpha = Math.min(1, h * 5);
    stroke(ctx, [[at(low, y(low)), at(high, y(high))]], colours.ink, tall ? 2.2 : 2.7);
    dot(ctx, q, tall ? 4.6 : 5.8, colours.ink);
    ctx.restore();
    dot(ctx, touch, tall ? 4.6 : 5.8, colours.clay);
  };
  step(1.4);
  items.push({ gap: 0.2, seconds: 1.1, retires: true, draw: (ctx, colours, p) => secant(ctx, colours, plot.h * p) });
  const column = tall ? 24 : (arabic ? 62 : 516), rows = tall ? [450, 530, 594] : [204, 322, 424, 524];
  ink(formula(["f'(x) =", ["lim"], ["frac", "(x + h)² - x²", "h"]], column, rows[0], size).lines, "accent", pen, { gap: 0.2 });
  const indent = column + write("f'(x) ", 0, 0, size).end;

  step(1.2);
  items.push({ gap: 0, seconds: 2.6, retires: true, draw: (ctx, colours, p) => secant(ctx, colours, plot.h * (1 - p)) });

  step(0);
  ink(formula(["=", ["lim"], ["frac", "2xh + h²", "h"]], indent, rows[1], size).lines, "accent", pen);
  const last = formula(["=", ["lim"], "(2x + h) =", 0.34, "2x"], indent, rows[2], size);
  ink(last.lines, "accent", pen, { gap: 0.2 });
  ink([loop((last.marks[2] + last.end - size * 0.3) / 2 + 1, rows[2], size * 0.86, size * 0.8, 0.66, 1.06)], "clay", pen * 1.05, { seconds: 0.7, gap: 0.15 });
  if (!tall) ink(write("f'(1) = 2(1) = 2", column, rows[3], size * 0.9).lines, "ink", pen * 0.9, { gap: 0.2 });
  return { steps };
}

function dot(ctx, [x, y], radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), 0, 7); ctx.fill();
}

/** Works out how long the pen takes over a group of strokes. */
function measure(item) {
  item.lengths = item.lines.map((points) => points.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 1.5, 0));
  item.total = item.lengths.reduce((a, b) => a + b, 0);
  item.gap ??= 0.08;
  item.seconds ??= Math.max(0.35, Math.min(2.6, item.total / (item.width * 200)));
  return item;
}

function trace(ctx, points, length = Infinity) {
  ctx.moveTo(...points[0]);
  let used = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], part = Math.hypot(bx - ax, by - ay);
    if (used + part > length) {
      const t = (length - used) / part, tip = [ax + (bx - ax) * t, ay + (by - ay) * t];
      ctx.lineTo(...tip);
      return tip;
    }
    ctx.lineTo(bx, by);
    used += part;
  }
  return points[points.length - 1];
}

function stroke(ctx, lines, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const points of lines) trace(ctx, points);
  ctx.stroke();
}

function drawItem(ctx, item, colours, progress) {
  ctx.setLineDash(item.dash ? [8, 7] : []);
  if (item.draw) { item.draw(ctx, colours, progress * progress * (3 - 2 * progress)); return; }
  if (progress >= 1) { stroke(ctx, item.lines, colours[item.colour], item.width); return; }
  let left = item.total * progress, tip;
  ctx.strokeStyle = colours[item.colour];
  ctx.lineWidth = item.width;
  ctx.beginPath();
  for (let i = 0; i < item.lines.length && left > 0; i++) {
    tip = trace(ctx, item.lines[i], left);
    left -= item.lengths[i];
  }
  ctx.stroke();
  if (tip) { // the nib
    dot(ctx, tip, item.width * 1.25, colours[item.colour]);
  }
}

/* ---------- The visitor's ink ---------- */

const INKS = ["ink", "accent", "clay", "honey"];
const MARKER = 0.026, ERASER = 0.016;

/** Fills one pressure-sensitive stroke as a single shape, so overlaps never show. Points are [x, y, radius]. */
function fillInk(ctx, points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach(([x, y, r], i) => {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (!i) return;
    const [px, py, pr] = points[i - 1], length = Math.hypot(x - px, y - py);
    if (length < 0.01) return;
    const nx = -(y - py) / length, ny = (x - px) / length;
    ctx.moveTo(px - nx * pr, py - ny * pr);
    ctx.lineTo(x - nx * r, y - ny * r);
    ctx.lineTo(x + nx * r, y + ny * r);
    ctx.lineTo(px + nx * pr, py + ny * pr);
    ctx.closePath();
  });
  ctx.fill();
}

/** Rounds the corners between samples with quadratic curves through their midpoints. */
function soften(points) {
  if (points.length < 3) return points;
  const out = [points[0]];
  const middle = (a, b) => a.map((value, k) => (value + b[k]) / 2);
  let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const to = middle(points[i], points[i + 1]);
    const steps = Math.max(2, Math.min(10, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push(from.map((value, k) => u * u * value + 2 * u * t * points[i][k] + t * t * to[k]));
    }
    from = to;
  }
  out.push(points[points.length - 1]);
  return out;
}

// Ink from the tall page is shown on the wide one small enough for the whole page to fit, in the middle.
const FIT = (WIDE.height / WIDE.width) / (TALL.height / TALL.width);
const fitted = (mark, page) => (mark.tall && page === WIDE ? FIT : 1);

/** Marks are kept as fractions of the page width, so they stay put when the sheet changes size. */
function drawInk(ctx, mark, colours, page) {
  const unit = page.width * fitted(mark, page);
  ctx.save();
  ctx.translate((page.width - unit) / 2, 0);
  drawMark(ctx, mark, colours, unit);
  ctx.restore();
}

function drawMark(ctx, mark, colours, unit) {
  const points = soften(mark.points.map((point) => point.map((value) => value * unit)));
  if (mark.tool === "pen") { fillInk(ctx, points, colours[mark.colour]); return; }
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.setLineDash([]);
  const [x, y] = points[0];
  stroke(ctx, [points.length > 1 ? points : [[x, y], [x + 0.1, y]]], colours[mark.colour === "ink" ? "honey" : mark.colour], MARKER * unit);
  ctx.restore();
}

/* ---------- The element ---------- */

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const ICONS = {
  prev: icon('<path class="f" d="M18 5.5v13L8.5 12z"/><path d="M6 5.5v13"/>'),
  next: icon('<path class="f" d="M6 5.5v13l9.5-6.5z"/><path d="M18 5.5v13"/>'),
  play: icon('<path class="f" d="M8 5v14l11-7z"/>'),
  pause: icon('<path d="M9 6v12M15 6v12" stroke-width="3.2"/>'),
  replay: icon('<path d="M5 12a7 7 0 1 0 2.3-5.2M7.5 3v4h4"/>'),
  undo: icon('<path d="M8.5 5 4.5 9l4 4M4.5 9H14a5 5 0 0 1 0 10H9"/>'),
  clear: icon('<path d="M5 7h14M10 4h4M7 7l1 12.5h8L17 7"/>'),
};
// The pens stand in the tray with their tips up; the one in use stands taller.
const PENS = {
  pen: '<svg viewBox="0 0 28 60" aria-hidden="true"><path class="body" d="M7 60V24l5-14h4l5 14v36z"/><path class="tip" d="M12 10 14 3l2 7z"/><path class="band" d="M7 30h14"/></svg>',
  marker: '<svg viewBox="0 0 28 60" aria-hidden="true"><path class="body" d="M5 60V27l4-9h10l4 9v33z"/><path class="tip" d="M10 18V9l8-4v13z"/><path class="band" d="M5 33h18"/></svg>',
  eraser: '<svg viewBox="0 0 28 60" aria-hidden="true"><path class="body" d="M6 60V28h16v32z"/><path class="rubber" d="M6 28V14q0-6 8-6t8 6v14z"/><path class="band" d="M6 33h16"/></svg>',
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

class WaraqSheet extends HTMLElement {
  static observedAttributes = ["lang"];

  connectedCallback() {
    if (!this.paper) this.build();
    this.observers = [new ResizeObserver(() => this.resize()), new IntersectionObserver((entries) => this.seen(entries), { threshold: [0, 0.45] }), new MutationObserver(() => this.recolour())];
    this.observers[0].observe(this.paper);
    this.observers[1].observe(this.paper);
    this.observers[2].observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    this.dark = matchMedia("(prefers-color-scheme: dark)");
    this.dark.addEventListener("change", this.recolourSoon);
    this.upright = matchMedia("(orientation: portrait)");
    this.upright.addEventListener("change", this.turned);
    document.addEventListener("keydown", this.escape);
  }

  disconnectedCallback() {
    this.observers.forEach((observer) => observer.disconnect());
    this.dark.removeEventListener("change", this.recolourSoon);
    this.upright.removeEventListener("change", this.turned);
    document.removeEventListener("keydown", this.escape);
    this.playing = false;
  }

  attributeChangedCallback(name, before, after) {
    if (this.paper && before !== after) this.translate();
  }

  recolourSoon = () => requestAnimationFrame(() => this.recolour());
  /** Turning the device puts the pen down, so a swipe scrolls again. */
  turned = () => { if (this.finger) { this.drop(); this.pick(null); } };
  escape = (event) => { if (event.key === "Escape" && this.tool) this.putDown(true); };

  /* Public: play(), pause(), reset() */
  play() {
    this.started = true;
    if (this.step >= this.last && this.time >= this.length()) this.go(0);
    this.playing = true;
    this.single = false;
    this.sync();
  }
  pause() { this.started = true; this.playing = false; this.sync(); }
  reset() {
    this.playing = false;
    this.marks = []; this.history = [];
    this.go(0);
    this.sync();
    this.redrawInk();
  }

  /* ----- Building ----- */

  build() {
    this.marks = []; this.history = [];
    this.step = 0; this.time = 0;
    this.playing = false; this.started = false; this.visible = false;
    this.tool = null; this.colour = "ink";
    const button = (name, content = ICONS[name]) => `<button type="button" data-do="${name}">${content}</button>`;
    this.innerHTML = `
      <div class="ws-paper"><canvas role="img"></canvas><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas></div>
      <div class="ws-dock">
        <div class="ws-caption"><span class="ws-count" dir="ltr"></span><p></p></div>
        <div class="ws-player" role="group">${button("prev")}${button("toggle", ICONS.play)}${button("next")}${button("replay")}</div>
        <p class="ws-note"></p>
        <button type="button" class="ws-done" data-do="done" hidden></button>
        <div class="ws-tray" role="group">
          <div class="ws-inks">${INKS.map((ink) => `<button type="button" data-ink="${ink}"><i></i></button>`).join("")}</div>
          <div class="ws-pens">${Object.keys(PENS).map((pen) => `<button type="button" data-tool="${pen}">${PENS[pen]}</button>`).join("")}</div>
        </div>
        <div class="ws-edit">${button("undo")}${button("clear")}</div>
      </div>`;
    const find = (selector) => this.querySelector(selector);
    this.paper = find(".ws-paper");
    this.canvases = [...this.querySelectorAll("canvas")];
    [this.base, this.ink, this.live] = this.canvases.map((canvas) => canvas.getContext("2d"));
    this.caption = find(".ws-caption p"); this.count = find(".ws-count"); this.note = find(".ws-note");
    this.doneButton = find(".ws-done");
    this.addEventListener("click", (event) => this.press(event));
    this.listen();
    this.translate();
  }

  translate() {
    this.arabic = (this.getAttribute("lang") || "en").startsWith("ar");
    this.copy = COPY[this.arabic ? "ar" : "en"];
    this.dir = this.arabic ? "rtl" : "ltr";
    const label = (selector, text) => { const node = this.querySelector(selector); node.setAttribute("aria-label", text); if (node.matches("button")) node.title = text; };
    for (const name of ["prev", "next", "replay", "undo", "clear"]) label(`[data-do="${name}"]`, this.copy[name]);
    for (const name of ["pen", "marker", "eraser"]) label(`[data-tool="${name}"]`, this.copy[name]);
    INKS.forEach((ink, i) => label(`[data-ink="${ink}"]`, this.copy.colours[i]));
    label(".ws-player", this.copy.player); label(".ws-tray", this.copy.tray);
    this.note.textContent = this.copy.note;
    this.doneButton.textContent = this.copy.done;
    this.page = null;
    this.resize();
    this.sync();
  }

  resize() {
    const width = this.paper.clientWidth;
    if (!width) return;
    const tall = width < 700, page = tall ? TALL : WIDE, ratio = Math.min(devicePixelRatio || 1, tall ? 3 : 2);
    if (!this.scene || this.page !== page) {
      // The same step can take longer in the other shape: a finished one stays finished.
      const done = this.scene && this.time >= this.length();
      this.page = page;
      this.scene = compose(tall, this.arabic);
      this.last = this.scene.steps.length - 1;
      this.time = done ? this.length() : Math.min(this.time, this.length());
    } else if (this.width === width && this.ratio === ratio) return;
    this.width = width; this.ratio = ratio;
    this.scale = width / page.width;
    this.paper.style.setProperty("--ws-dot", `${page.dot * this.scale}px`);
    for (const canvas of this.canvases) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(this.paper.clientHeight * ratio);
    }
    this.recolour();
  }

  recolour() {
    if (!this.width) return;
    const style = getComputedStyle(this.paper);
    const [r, g, b] = style.backgroundColor.match(/[\d.]+/g).map(Number);
    this.toggleAttribute("data-dark", r * 0.3 + g * 0.6 + b * 0.1 < 128);
    this.colours = Object.fromEntries(["ink", "accent", "clay", "honey", "muted"].map((name) => [name, style.getPropertyValue(`--ws-${name}`).trim()]));
    this.redrawLesson();
    this.redrawInk();
  }

  /* ----- The lesson ----- */

  length(step = this.scene.steps[this.step]) { return step.items.reduce((sum, item) => sum + item.gap + item.seconds, 0); }

  go(step) {
    this.step = Math.max(0, Math.min(this.last, step));
    this.time = 0;
    this.redrawLesson();
  }

  finish() {
    this.playing = false;
    this.step = this.last;
    this.time = this.length();
    this.redrawLesson();
    this.sync();
  }

  prepare(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(this.scale * this.ratio, 0, 0, this.scale * this.ratio, 0, 0);
    ctx.lineCap = ctx.lineJoin = "round";
  }

  /** Finished strokes stay on the base canvas; only what is moving is redrawn each frame. */
  redrawLesson() {
    if (!this.scene || !this.colours) return;
    this.prepare(this.base);
    this.baked = 0;
    for (let i = 0; i < this.step; i++) for (const item of this.scene.steps[i].items) if (!item.retires) drawItem(this.base, item, this.colours, 1);
    this.drawLive();
  }

  drawLive() {
    this.prepare(this.live);
    let start = 0;
    const { items } = this.scene.steps[this.step];
    items.forEach((item, i) => {
      start += item.gap;
      const progress = item.still ? 1 : Math.min(1, (this.time - start) / item.seconds + 1e-6);
      start += item.seconds;
      if (progress <= 0) return;
      if (progress >= 1 && !item.retires) {
        if (i >= this.baked) { drawItem(this.base, item, this.colours, 1); this.baked = i + 1; }
      } else drawItem(this.live, item, this.colours, progress);
    });
    if (this.mark && this.mark.points.length) drawInk(this.live, this.mark, this.colours, this.page);
  }

  tick = (now) => {
    this.frame = 0;
    const passed = Math.min(0.05, (now - (this.clock || now)) / 1000);
    this.clock = now;
    if (this.playing) {
      this.time += passed;
      const end = this.length() + (this.single ? 0 : this.scene.steps[this.step].hold);
      if (this.time >= end) {
        if (this.single || this.step === this.last) { this.time = this.length(); this.playing = false; this.drawLive(); }
        else this.go(this.step + 1);
        this.sync();
      }
    }
    this.drawLive();
    this.wake();
  };

  /** Runs frames only while something moves and the sheet is on screen. */
  wake() {
    if ((this.playing && this.visible) || this.mark) this.frame ||= requestAnimationFrame(this.tick);
    else this.clock = 0;
  }

  seen(entries) {
    const { isIntersecting, intersectionRatio, boundingClientRect } = entries[entries.length - 1];
    this.visible = isIntersecting;
    if (!isIntersecting && this.tool) this.pick(null);
    const enough = intersectionRatio >= 0.45 || (isIntersecting && boundingClientRect.height > innerHeight * 1.2);
    if (enough && !this.started) {
      this.started = true;
      if (reduced.matches) this.finish(); else this.play();
    }
    this.wake();
  }


  sync() {
    if (!this.scene) return;
    const { copy, step, last } = this, ended = step === last && this.time >= this.length();
    const set = (name, disabled) => { this.querySelector(`[data-do="${name}"]`).disabled = disabled; };
    const toggle = this.querySelector('[data-do="toggle"]'), label = this.playing ? copy.pause : copy.play;
    if (toggle.title !== label) { toggle.title = label; toggle.setAttribute("aria-label", label); toggle.innerHTML = this.playing ? ICONS.pause : ICONS.play; }
    set("prev", step === 0); set("next", step === last && ended);
    set("undo", !this.history.length); set("clear", !this.marks.length);
    this.count.textContent = `${step + 1}/${last + 1}`;
    this.count.setAttribute("aria-label", copy.step(step + 1, last + 1));
    if (this.shown !== copy.steps[step]) {
      this.shown = copy.steps[step];
      this.caption.replaceChildren(...this.shown.split(/[{}]/).map((part, i) => {
        if (i % 2 === 0) return part;
        const maths = document.createElement("bdi");
        maths.dir = "ltr"; maths.textContent = part;
        return maths;
      }));
      this.canvases[0].setAttribute("aria-label", copy.alt + this.shown.replace(/[{}]/g, ""));
    }
    this.wake();
  }

  press(event) {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const { tool, ink } = button.dataset, action = button.dataset.do;
    if (tool) { this.pick(this.tool === tool ? null : tool); return; }
    if (ink) { this.colour = ink; this.pick(this.tool === "marker" ? "marker" : "pen"); return; }
    if (["prev", "next", "replay"].includes(action)) {
      // After a press the captions are announced; while the lesson plays by itself they stay quiet.
      this.caption.setAttribute("aria-live", "polite");
      const wasPlaying = this.playing;
      this.started = true;
      this.go(action === "replay" ? 0 : this.step + (action === "prev" ? -1 : 1));
      this.playing = true;
      this.single = !wasPlaying && (action === "prev" || action === "next");
      if (reduced.matches) { this.playing = false; this.time = this.length(); this.redrawLesson(); }
      this.sync();
    } else if (action === "toggle") {
      if (this.playing) this.pause();
      else if (reduced.matches) this.finish();
      else this.play();
    } else if (action === "done") {
      this.putDown(event.detail === 0);
    } else if (action === "undo") {
      const change = this.history.pop();
      this.marks = change;
      this.redrawInk(); this.sync();
    } else if (action === "clear") {
      this.change([]);
    }
  }

  /* ----- Writing ----- */

  /** Choosing a pen lets a finger write. Without one, a finger scrolls the page as usual. */
  pick(tool, byHand = false) {
    if (tool && !this.tool) this.origin = document.activeElement;
    this.tool = tool;
    this.finger = Boolean(tool) && !byHand;
    this.paper.dataset.holding = tool || "";
    this.toggleAttribute("data-writing", this.finger);
    this.doneButton.hidden = !tool;
    this.toggleAttribute("data-tool-out", Boolean(tool));
    for (const node of this.querySelectorAll("[data-tool]")) node.setAttribute("aria-pressed", node.dataset.tool === tool);
    for (const node of this.querySelectorAll("[data-ink]")) node.setAttribute("aria-pressed", node.dataset.ink === this.colour);
    this.style.setProperty("--ws-pen", `var(--ws-${this.colour})`);
    this.style.setProperty("--ws-mark", `var(--ws-${this.colour === "ink" ? "honey" : this.colour})`);
  }

  /** Finishes writing. Focus returns to the button that started it; only the keyboard may scroll there. */
  putDown(byKeyboard) {
    const back = this.origin?.matches("button") && this.origin.offsetParent ? this.origin : this.querySelector(`[data-tool="${this.tool}"]`);
    const move = this.finger;
    this.pick(null);
    if (move) back.focus({ preventScroll: !byKeyboard });
  }

  change(marks) {
    this.history.push(this.marks);
    this.marks = marks;
    this.redrawInk();
    this.sync();
  }

  redrawInk() {
    if (!this.colours) return;
    this.prepare(this.ink);
    for (const mark of this.marks) drawInk(this.ink, mark, this.colours, this.page);
  }

  listen() {
    const paper = this.paper;
    const position = (event) => {
      const box = paper.getBoundingClientRect();
      return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.width];
    };
    // Safari would scroll the page with Apple Pencil too. The Pencil always writes; a finger only when a pen is chosen.
    paper.addEventListener("touchstart", (event) => { if (event.changedTouches[0].touchType === "stylus") event.preventDefault(); }, { passive: false });
    paper.addEventListener("pointerdown", (event) => {
      if (event.button || event.target.closest("button")) return;
      const touch = event.pointerType === "touch";
      if (this.pointer != null) { if (touch) this.drop(); return; }
      if (touch && !this.finger) return;
      if (!this.tool) this.pick("pen", true);
      this.pointer = event.pointerId;
      paper.setPointerCapture(event.pointerId);
      this.begin(position(event), event);
    });
    paper.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.pointer) return;
      const events = event.getCoalescedEvents?.() || [];
      for (const sample of events.length ? events : [event]) this.extend(position(sample), sample);
    });
    const end = (event) => { if (event.pointerId === this.pointer) this.commit(); };
    paper.addEventListener("pointerup", end);
    paper.addEventListener("lostpointercapture", end);
    paper.addEventListener("pointercancel", (event) => { if (event.pointerId === this.pointer) this.drop(); });
  }

  begin([x, y], event) {
    this.started = true;
    if (this.tool === "eraser") { this.kept = this.marks; this.erase(x, y); return; }
    this.fine = 0.0019 * (this.page === TALL ? 2 : 1);
    this.mark = { tool: this.tool, colour: this.colour, tall: this.page === TALL, points: [[x, y, this.radius(event, 0)]] };
    this.when = event.timeStamp;
    this.wake();
  }

  extend([x, y], event) {
    if (this.tool === "eraser") { this.erase(x, y); return; }
    if (!this.mark) return;
    const { points } = this.mark, [px, py, pr] = points[points.length - 1], moved = Math.hypot(x - px, y - py);
    if (moved * this.width < 1) return;
    const speed = moved * this.width / Math.max(1, event.timeStamp - this.when);
    this.when = event.timeStamp;
    // Ease both the position and the width a little: steadier lines without visible lag.
    points.push([px + (x - px) * 0.75, py + (y - py) * 0.75, pr + (this.radius(event, speed) - pr) * 0.3]);
    this.tip = [x, y];
  }

  /** Real pressure when the device reports it; otherwise faster strokes are a little thinner. */
  radius(event, speed) {
    const pressed = event.pointerType === "pen" && event.pressure > 0 ? 0.45 + event.pressure * 1.25 : 1.15 - Math.min(0.5, speed * 0.16);
    return this.fine * pressed;
  }

  erase(px, py) {
    const near = (mark) => mark.points.some(([ax, ay], i) => {
      const fit = fitted(mark, this.page), x = (px - (1 - fit) / 2) / fit, y = py / fit;
      const [bx, by] = mark.points[i + 1] || [ax, ay], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(ax + dx * t - x, ay + dy * t - y) < ERASER / fit + (mark.tool === "marker" ? MARKER / 2 : 0);
    });
    const left = this.marks.filter((mark) => !near(mark));
    if (left.length !== this.marks.length) { this.marks = left; this.redrawInk(); }
  }

  commit() {
    this.pointer = null;
    if (this.kept) {
      if (this.kept !== this.marks) this.history.push(this.kept);
      this.kept = null;
    } else if (this.mark) {
      const { mark } = this;
      if (this.tip) mark.points.push([...this.tip, mark.points[mark.points.length - 1][2] * 0.7]);
      this.mark = this.tip = null;
      this.history.push(this.marks);
      this.marks = [...this.marks, mark];
      drawInk(this.ink, mark, this.colours, this.page);
      this.drawLive();
    }
    this.sync();
  }

  /** The browser took over the touch, for example to scroll or zoom: forget the unfinished stroke. */
  drop() {
    if (this.kept) { this.marks = this.kept; this.redrawInk(); }
    this.pointer = this.mark = this.tip = this.kept = null;
    this.drawLive();
  }
}
customElements.define("waraq-sheet", WaraqSheet);
})();
