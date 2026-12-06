const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function oklchToLinearSrgb(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function parseOklch(value) {
  const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)%)?\s*\)$/.exec(
    value.trim(),
  );
  if (!match) throw new Error(`Color OKLCH no válido: ${value}`);
  return {
    L: Number(match[1]),
    C: Number(match[2]),
    h: Number(match[3]),
    alpha: match[4] === undefined ? 1 : Number(match[4]) / 100,
  };
}

export function toSrgb(value) {
  const { L, C, h, alpha } = parseOklch(value);
  const linear = oklchToLinearSrgb(L, C, h);
  const inGamut = linear.every((channel) => channel >= -0.0005 && channel <= 1.0005);
  return {
    linear: linear.map((channel) => Math.min(1, Math.max(0, channel))),
    alpha,
    inGamut,
  };
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

function composite(foreground, background) {
  return foreground.linear.map((channel, index) =>
    toLinear(toGamma(channel) * foreground.alpha + toGamma(background[index]) * (1 - foreground.alpha)),
  );
}

function luminance([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolve(color, under) {
  const srgb = toSrgb(color);
  return srgb.alpha < 1 ? composite(srgb, under) : srgb.linear;
}

export function contrast(foreground, background, under) {
  const underLinear = under ? toSrgb(under).linear : [1, 1, 1];
  const backgroundLinear = resolve(background, underLinear);
  const foregroundLinear = resolve(foreground, backgroundLinear);
  const a = luminance(foregroundLinear);
  const b = luminance(backgroundLinear);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function withAlpha(value, percent) {
  const { L, C, h } = parseOklch(value);
  return `oklch(${L} ${C} ${h} / ${percent}%)`;
}

export function toHex(value) {
  const { linear } = toSrgb(value);
  return `#${linear
    .map((channel) =>
      Math.round(toGamma(channel) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
