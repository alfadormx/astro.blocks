type PerInstanceKey = 'id' | 'name' | 'anchorId';
type NestedPerInstanceKey = 'id' | 'anchorId';

type Leaf =
  string | number | boolean | bigint | symbol | null | undefined | ((...args: never[]) => unknown);

type StripNested<T> = T extends Leaf
  ? T
  : T extends readonly unknown[]
    ? { [I in keyof T]: StripNested<T[I]> }
    : T extends object
      ? { [K in keyof T as K extends NestedPerInstanceKey ? never : K]: StripNested<T[K]> }
      : T;

/**
 * Shared defaults merged under every repeated child. A layer can't set `id`, `name` or
 * `anchorId` at its top level, nor `id` or `anchorId` on any nested child or array element.
 * A nested `name` stays: a form `name` may repeat and `icon.name` picks the icon.
 * Distributes over unions so a discriminated child keeps its discriminant.
 */
export type LayerConfig<T> = T extends unknown
  ? { [K in keyof T as K extends PerInstanceKey ? never : K]?: StripNested<T[K]> }
  : never;
