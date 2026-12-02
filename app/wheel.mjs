import { weight } from './randomness.mjs';

const PALETTE = [
  ['#2055b3', '#fff', 'blue'], ['#f4be53', '#091323', 'gold'],
  ['#263451', '#edf3ff', 'navy'], ['#e6edf7', '#102340', 'white'],
  ['#3a8be5', '#071424', 'blue'], ['#80d9ce', '#0a2930', 'mint'],
  ['#172842', '#fff', 'navy'], ['#dd8b6a', '#141b28', 'rust'],
];

export function proportions(items) {
  const sum = items.reduce((total, item) => total + weight(item), 0);
  let start = 0;
  return items.map((item) => {
    const span = weight(item) / sum * 2 * Math.PI;
    const segment = { ...item, start, span, mid: start + span / 2 };
    start += span;
    return segment;
  });
}

export function rotationFor(items, index) {
  const segment = proportions(items)[index];
  return segment ? (360 - segment.mid * 180 / Math.PI) % 360 : 0;
}

function wheelColors(count) {
  const colors = Array.from({ length: count }, (_, i) => PALETTE[i % PALETTE.length]);
  if (count > 1 && colors.at(-1)[2] === colors[0][2]) {
    colors[count - 1] = PALETTE.find((color) => color[2] !== colors[0][2] && color[2] !== colors[count - 2][2]);
  }
  return colors;
}

function labelLines(label) {
  const words = label.split(/\s+/);
  if (label.length < 22 || words.length < 2) return [label];
  let best;
  for (let index = 1; index < words.length; index++) {
    const left = words.slice(0, index).join(' ');
    const right = words.slice(index).join(' ');
    const longest = Math.max(left.length, right.length);
    if (!best || longest < best.longest) best = { longest, lines: [left, right] };
  }
  return best.lines;
}

export function drawWheel(canvas, items) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const radius = size / 2 - 14;
  ctx.clearRect(0, 0, size, size);
  const colors = wheelColors(items.length);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  proportions(items).forEach((item, index) => {
    const from = item.start - Math.PI / 2;
    const to = from + item.span;
    const [bg, fg] = colors[index];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, from, to);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#0e1930';
    ctx.lineWidth = 3;
    ctx.stroke();

    const lines = labelLines(item.name);
    const wedge = 2 * Math.sin(Math.min(Math.PI / 2, item.span / 2)) * (radius - 30);
    let fontSize = Math.min(35, wedge / (lines.length === 2 ? 2.45 : 1.5));
    if (fontSize < 18) return;
    const theta = (from + to) / 2;
    const outer = radius - 36;
    const left = Math.cos(theta) < 0;
    ctx.save();
    ctx.rotate(theta + (left ? Math.PI : 0));
    ctx.textAlign = left ? 'left' : 'right';
    ctx.translate(left ? -outer : outer, 0);
    ctx.textBaseline = 'middle';
    const maxWidth = radius * .62;
    ctx.font = '800 ' + fontSize + 'px "Barlow Condensed", sans-serif';
    const measure = Math.max(...lines.map((line) => ctx.measureText(line).width));
    if (measure > maxWidth) {
      fontSize *= maxWidth / measure;
      ctx.font = '800 ' + fontSize + 'px "Barlow Condensed", sans-serif';
    }
    ctx.fillStyle = fg;
    for (const [position, line] of lines.entries()) {
      ctx.fillText(line, 0, (position - (lines.length - 1) / 2) * (fontSize + 2), maxWidth);
    }
    ctx.restore();
  });
  ctx.beginPath();
  ctx.arc(0, 0, radius + 1, 0, Math.PI * 2);
  ctx.strokeStyle = '#253858';
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#b6c6df';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
