import type { ElementHandle, Locator } from '@playwright/test';

/**
 * WCAG contrast ratio of an element's text colour against what is painted behind it: translucent
 * backgrounds (`bg-primary/10`) are composited over the first opaque one, and `opacity` on the
 * element or an ancestor fades its text into that backdrop. Pass `layer` when the fill is painted by
 * a sibling rather than an ancestor, such as a Container `background` layer: the walk takes its
 * fill on reaching the layer's parent.
 */
export function contrastRatio(target: Locator, layer?: ElementHandle<Element>): Promise<number> {
  return target.evaluate((el, layer) => {
    document.getAnimations().forEach((animation) => animation.finish());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (colour: string): [number, number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const luminance = ([r, g, b]: number[]) => {
      const [R, G, B] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    };
    const over = (top: number[], alpha: number, bottom: number[]) =>
      top.slice(0, 3).map((v, i) => v * alpha + bottom[i] * (1 - alpha));

    const layers: [number, number, number, number][] = [];
    let backdrop = [255, 255, 255];
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (layer && node === layer.parentElement) {
        const fill = rgba(getComputedStyle(layer).backgroundColor);
        if (fill[3] > 0.99) {
          backdrop = fill.slice(0, 3);
          break;
        }
        if (fill[3] > 0) layers.push(fill);
      }
      const style = getComputedStyle(node);
      const colour = rgba(style.backgroundColor);
      if (colour[3] > 0.99) {
        backdrop = colour.slice(0, 3);
        break;
      }
      opacity *= Number(style.opacity);
      if (colour[3] > 0) layers.push(colour);
    }
    const background = layers.reduceRight((below, layer) => over(layer, layer[3], below), backdrop);
    const text = rgba(getComputedStyle(el).color);
    const blended = over(text, text[3] * opacity, background);
    const [hi, lo] = [luminance(blended), luminance(background)].sort((a, b) => b - a);
    return (hi + 0.05) / (lo + 0.05);
  }, layer);
}

/** WCAG contrast ratio of the `::selection` text colour against its fill, on `target`. */
export function selectionContrastRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgb = (colour: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    };
    const luminance = (colour: number[]) => {
      const [R, G, B] = colour.map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    };
    const style = getComputedStyle(el, '::selection');
    const [hi, lo] = [luminance(rgb(style.color)), luminance(rgb(style.backgroundColor))].sort(
      (a, b) => b - a
    );
    return (hi + 0.05) / (lo + 0.05);
  });
}
