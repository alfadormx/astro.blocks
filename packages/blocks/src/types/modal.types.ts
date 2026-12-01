import type { HTMLAttributes } from 'astro/types';
import type { ButtonProps } from './button.types';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type ModalPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface ModalProps extends Omit<HTMLAttributes<'div'>, 'class' | 'hidden'> {
  /**
   * Id that `data-modal-trigger` and `data-modal-close` buttons target.
   * @default generated
   */
  id?: string;
  /** Renders the modal open; after that its script owns the root's `hidden` attribute (default: false). */
  open?: boolean;
  size?: ModalSize;
  position?: ModalPosition;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  backdropClass?: string;
  class?: string;
  /** Close button config merged over the default icon button; `false` hides it (default: rendered). */
  closeButton?: ButtonProps | false;
}
