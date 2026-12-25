/** Paint a CSS colour over its backing and read back sRGB bytes, including alpha. */
export function painted(color: string, under = "#fff"): [number, number, number] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d canvas context");
  ctx.fillStyle = "#000";
  ctx.fillStyle = under;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a: [number, number, number], b: [number, number, number]): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function contrastOn(color: string, background: string): number {
  const under = painted(background);
  return contrast(painted(color, `rgb(${under.join(",")})`), under);
}

/** Read the solid 1px spread from the painted shadow stack, not a class or token. */
export function ringColour(style: CSSStyleDeclaration): string {
  const colour = style.boxShadow.match(
    /(?:rgba?|oklab|oklch|color)\([^()]+\)(?= 0px 0px 0px 1px(?:,|$))/,
  )?.[0];
  if (!colour) throw new Error(`no solid 1px ring in ${style.boxShadow}`);
  return colour;
}
