import { cn } from './styles';

type PlainObject = Record<string, unknown>;
type ClassLists = Map<PlainObject, Map<string, string[]>>;

const isPlainObject = (v: unknown): v is PlainObject => {
  if (v === null || typeof v !== 'object') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};

const isClassKey = (k: string) =>
  k === 'class' || k.endsWith('Class') || k.endsWith('class') || k === 'className';

const classTokens = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) {
    return value
      .filter((v) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
      .map(String);
  }
  if (value != null && typeof value !== 'object') return [String(value)];
  return [];
};

// An own `__proto__` key (from JSON or YAML) would otherwise write to the prototype.
const isUnsafeKey = (key: string) => key === '__proto__';

const copy = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(copy);
  if (!isPlainObject(value)) return value;
  const out: PlainObject = {};
  for (const key of Object.keys(value)) {
    if (!isUnsafeKey(key)) out[key] = copy(value[key]);
  }
  return out;
};

// Class tokens are kept per target object, so replacing that object drops them with it.
function mergeInto(target: PlainObject, source: PlainObject, classes: ClassLists) {
  for (const key of Object.keys(source)) {
    if (isUnsafeKey(key)) continue;
    const value = source[key];
    if (value === undefined) {
      if (!Object.hasOwn(target, key)) target[key] = undefined;
      continue;
    }
    if (isClassKey(key)) {
      const tokens = classTokens(value);
      if (tokens.length > 0) {
        const lists = classes.get(target) ?? new Map<string, string[]>();
        classes.set(target, lists);
        lists.set(key, [...(lists.get(key) ?? []), ...tokens]);
      }
      target[key] = copy(value);
      continue;
    }
    if (isPlainObject(value)) {
      const current = target[key];
      const next: PlainObject = isPlainObject(current) ? current : {};
      target[key] = next;
      mergeInto(next, value, classes);
      continue;
    }
    target[key] = copy(value);
  }
}

const resolveClass = (values: string[]) =>
  cn(...new Set(values.flatMap((v) => v.split(/\s+/)).filter(Boolean)));

export function mergeConfigs<T extends object = PlainObject>(
  ...configs: Array<Partial<T> | null | undefined>
): T {
  const result: PlainObject = {};
  const classes: ClassLists = new Map();
  for (const config of configs) {
    if (config != null) mergeInto(result, config as PlainObject, classes);
  }
  for (const [target, lists] of classes) {
    for (const [key, values] of lists) target[key] = resolveClass(values);
  }
  return result as T;
}
