type Rgb = readonly [number, number, number];
type Rgba = readonly [number, number, number, number];

/** Composite CSS colour layers onto a cleared 1x1 canvas and read back sRGB RGBA bytes. */
export function composite(...colours: string[]): [number, number, number, number] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d canvas context");
  ctx.clearRect(0, 0, 1, 1);
  for (const colour of colours) {
    ctx.fillStyle = "#000";
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
  }
  const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a];
}

/** Paint a CSS colour over its backing and read back sRGB bytes, including alpha compositing. */
export function painted(color: string, under = "#fff"): [number, number, number] {
  const [r, g, b] = composite(under, color);
  return [r, g, b];
}

function luminance([r, g, b]: Rgb | Rgba): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a: Rgb | Rgba, b: Rgb | Rgba): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function contrastOn(color: string, background: string): number {
  const under = painted(background);
  return contrast(painted(color, `rgb(${under.join(",")})`), under);
}

/** Read a solid spread from the painted shadow stack, not a class or token. */
export function ringColour(style: CSSStyleDeclaration, spread = 1, inset = false): string {
  const colour = style.boxShadow.match(
    new RegExp(
      `(?:rgba?|oklab|oklch|color)\\([^()]+\\)(?= 0px 0px 0px ${spread}px${inset ? " inset" : ""}(?:,|$))`,
    ),
  )?.[0];
  if (!colour)
    throw new Error(`no solid ${spread}px ${inset ? "inset " : ""}ring in ${style.boxShadow}`);
  return colour;
}
