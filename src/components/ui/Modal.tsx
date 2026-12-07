'use client';

import React, {
  forwardRef,
  HTMLAttributes,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import * as Portal from '@radix-ui/react-portal';

// =============================================================================
// Modal Component
// An accessible modal dialog with focus trap, backdrop click, and escape key
// =============================================================================

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ModalProps {
  /** Whether the modal is open */
  open: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Modal size */
  size?: ModalSize;
  /** Whether clicking the backdrop closes the modal */
  closeOnBackdropClick?: boolean;
  /** Whether pressing Escape closes the modal */
  closeOnEscape?: boolean;
  /** Modal content */
  children: ReactNode;
}

export interface ModalHeaderProps extends HTMLAttributes<HTMLDivElement> {
  /** Modal title */
  title?: string;
  /** Whether to show the close button */
  showCloseButton?: boolean;
  /** Close button click handler (usually passed from parent Modal) */
  onClose?: () => void;
  children?: ReactNode;
}

export interface ModalBodyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export interface ModalFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Align footer content */
  align?: 'left' | 'center' | 'right' | 'between';
  children: ReactNode;
}

// Size styles
const sizeStyles: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
};

// Focus trap hook
function useFocusTrap(isActive: boolean, containerRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const container = containerRef.current;
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'textarea:not([disabled])',
      'select:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
    ].join(', ');

    const getFocusableElements = () => {
      return Array.from(container.querySelectorAll<HTMLElement>(focusableSelectors));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab: going backwards
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: going forwards
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    // Store the previously focused element
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Focus the first focusable element in the modal
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    } else {
      // If no focusable elements, focus the container itself
      container.setAttribute('tabindex', '-1');
      container.focus();
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore focus to the previously focused element
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [isActive, containerRef]);
}

/**
 * Modal Component
 * 
 * An accessible modal dialog that uses React Portal for rendering outside the DOM
 * hierarchy. Includes focus trap, backdrop click to close, and escape key support.
 * All interactive elements have visible focus states (Requirement 8.7).
 * 
 * @example
 * <Modal open={isOpen} onClose={() => setIsOpen(false)}>
 *   <Modal.Header title="Confirm Action" onClose={() => setIsOpen(false)} />
 *   <Modal.Body>
 *     <p>Are you sure you want to continue?</p>
 *   </Modal.Body>
 *   <Modal.Footer>
 *     <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
 *     <Button variant="primary">Confirm</Button>
 *   </Modal.Footer>
 * </Modal>
 */
const ModalRoot: React.FC<ModalProps> = ({
  open,
  onClose,
  size = 'md',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  children,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Handle escape key
  const handleEscapeKey = useCallback(
    (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === 'Escape') {
        onClose();
      }
    },
    [closeOnEscape, onClose]
  );

  // Handle backdrop click
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (closeOnBackdropClick && event.target === event.currentTarget) {
        onClose();
      }
    },
    [closeOnBackdropClick, onClose]
  );

  // Set up escape key listener
  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleEscapeKey);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
      document.body.style.overflow = '';
    };
  }, [open, handleEscapeKey]);

  // Apply focus trap
  useFocusTrap(open, modalRef);

  if (!open) return null;

  return (
    <Portal.Root>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-modal-backdrop bg-slate-900/50 backdrop-blur-sm animate-fade-in"
        aria-hidden="true"
      />

      {/* Modal container */}
      <div
        className="fixed inset-0 z-modal overflow-y-auto"
        onClick={handleBackdropClick}
        role="presentation"
      >
        <div className="flex min-h-full items-center justify-center p-4">
          {/* Modal panel */}
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            className={`
              w-full ${sizeStyles[size]}
              bg-white rounded-lg shadow-xl
              transform transition-all
              animate-slide-up
            `.trim().replace(/\s+/g, ' ')}
          >
            {children}
          </div>
        </div>
      </div>
    </Portal.Root>
  );
};

/**
 * Modal.Header Component
 * 
 * Header section of a modal with title and optional close button.
 */
const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  (
    {
      title,
      showCloseButton = true,
      onClose,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    // If children are provided, render them directly
    if (children) {
      return (
        <div
          ref={ref}
          className={`px-6 py-4 border-b border-slate-200 ${className}`.trim()}
          {...props}
        >
          {children}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={`px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 ${className}`.trim()}
        {...props}
      >
        {title && (
          <h2 className="text-lg font-semibold text-slate-900">
            {title}
          </h2>
        )}
        {showCloseButton && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="
              p-1 rounded-md text-slate-400
              hover:text-slate-500 hover:bg-slate-100
              focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
              transition-colors duration-150
            "
            aria-label="Close modal"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    );
  }
);

ModalHeader.displayName = 'Modal.Header';

/**
 * Modal.Body Component
 * 
 * Main content area of a modal.
 */
const ModalBody = forwardRef<HTMLDivElement, ModalBodyProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`px-6 py-4 ${className}`.trim()}
        {...props}
      >
        {children}
      </div>
    );
  }
);

ModalBody.displayName = 'Modal.Body';

/**
 * Modal.Footer Component
 * 
 * Footer section of a modal, typically containing action buttons.
 */
const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  (
    {
      align = 'right',
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const alignStyles: Record<typeof align, string> = {
      left: 'justify-start',
      center: 'justify-center',
      right: 'justify-end',
      between: 'justify-between',
    };

    return (
      <div
        ref={ref}
        className={`
          px-6 py-4 border-t border-slate-200 bg-slate-50
          flex items-center gap-3
          ${alignStyles[align]}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        {...props}
      >
        {children}
      </div>
    );
  }
);

ModalFooter.displayName = 'Modal.Footer';

// Compose the Modal component with its subcomponents
export const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
});

export default Modal;
