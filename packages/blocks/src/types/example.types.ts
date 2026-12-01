import type { CodeBlockProps } from './codeblock.types';
import type { ContainerProps } from './container.types';

/**
 * Props for the Example component that renders live documentation examples
 * with preview and optional synchronized source code display.
 */
export interface ExampleProps {
  /** Raw source string (from `?raw` import, prioritized over sourceFile). */
  source?: string;

  /** Fallback path to example file, resolved relative to component (Astro files only). */
  sourceFile?: string;

  /**
   * Display scope for the source code.
   * - `full`: entire file including imports (default)
   * - `template-only`: template only, imports removed
   */
  sourceType?: 'full' | 'template-only';

  /**
   * CodeBlock showing the source, merged over the default `{ lang: 'astro', title: name }`.
   * The source is Example's own; `false` hides the CodeBlock for purely visual examples.
   */
  codeBlock?: Omit<CodeBlockProps, 'code'> | false;

  /**
   * Section identifier used in the `data-doc-section` attribute on the preview wrapper.
   * Used by browser tests to scope to this example. If not provided, falls back to 'example'.
   */
  name?: string;

  /** Classes joined last onto the Container root, after `container.class`. */
  class?: string;

  /** Container configuration for the Example wrapper, merged over the internal border and padding. */
  container?: ContainerProps;

  /** Classes on the preview wrapper (`data-doc-section`), merged over 'rounded-md border border-border/50 bg-surface p-4'. */
  exampleSlotClass?: string;
}
