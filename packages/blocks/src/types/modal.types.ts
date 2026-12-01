import type { HTMLAttributes } from 'astro/types';
import type { ButtonProps } from './button.types';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type ModalPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface ModalProps extends Omit<HTMLAttributes<'dialog'>, 'class' | 'open' | 'closedby'> {
  /**
   * Id that `data-modal-trigger` and `data-modal-close` buttons target.
   * @default generated
   */
  id?: string;
  /** Opens the modal, as a modal, when the page loads; after that its script owns the `<dialog>`'s `open` attribute (default: false). */
  open?: boolean;
  size?: ModalSize;
  position?: ModalPosition;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  /** Classes on the backdrop layer: the transparent full-screen `<dialog>`, and its `::backdrop` through `backdrop:` utilities. */
  backdropClass?: string;
  class?: string;
  /** Close button config merged over the default icon button; `false` hides it (default: rendered). */
  closeButton?: ButtonProps | false;
}
