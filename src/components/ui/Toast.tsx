'use client';

import React, {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import * as Portal from '@radix-ui/react-portal';

// =============================================================================
// Toast Component and System
// Toast notifications with auto-dismiss and configurable duration
// (Requirement 8.5: Display toast notifications for success/error states)
// =============================================================================

export type ToastType = 'success' | 'error' | 'warning' | 'info';
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

export interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

export interface ToastOptions {
  type?: ToastType;
  title: string;
  message?: string;
  /** Duration in milliseconds before auto-dismiss. Set to 0 to disable auto-dismiss. Default: 5000ms */
  duration?: number;
}

interface ToastContextValue {
  toasts: ToastData[];
  toast: (options: ToastOptions) => string;
  success: (title: string, message?: string) => string;
  error: (title: string, message?: string) => string;
  warning: (title: string, message?: string) => string;
  info: (title: string, message?: string) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Default toast duration (5 seconds)
const DEFAULT_DURATION = 5000;

// Generate unique IDs for toasts
let toastCount = 0;
const generateId = () => {
  toastCount += 1;
  return `toast-${toastCount}-${Date.now()}`;
};

// Toast icons by type
const ToastIcon: React.FC<{ type: ToastType }> = ({ type }) => {
  const iconClasses = 'h-5 w-5 flex-shrink-0';

  switch (type) {
    case 'success':
      return (
        <svg className={`${iconClasses} text-success-500`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'error':
      return (
        <svg className={`${iconClasses} text-error-500`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'warning':
      return (
        <svg className={`${iconClasses} text-warning-500`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'info':
    default:
      return (
        <svg className={`${iconClasses} text-primary-500`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
            clipRule="evenodd"
          />
        </svg>
      );
  }
};

// Background colors by toast type
const toastBgColors: Record<ToastType, string> = {
  success: 'bg-success-50 border-success-200',
  error: 'bg-error-50 border-error-200',
  warning: 'bg-warning-50 border-warning-200',
  info: 'bg-primary-50 border-primary-200',
};

// Individual Toast Item
interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (toast.duration === 0) return; // Don't auto-dismiss if duration is 0

    const duration = toast.duration || DEFAULT_DURATION;
    const timer = setTimeout(() => {
      setIsExiting(true);
      // Wait for exit animation before removing
      setTimeout(() => onDismiss(toast.id), 150);
    }, duration);

    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onDismiss]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => onDismiss(toast.id), 150);
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={`
        pointer-events-auto w-full max-w-sm overflow-hidden rounded-lg border shadow-lg
        ${toastBgColors[toast.type]}
        ${isExiting ? 'animate-fade-out' : 'animate-slide-in-right'}
        transition-all duration-150
      `.trim().replace(/\s+/g, ' ')}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <ToastIcon type={toast.type} />
          <div className="flex-1 min-w-0 pt-0.5">
            <p className="text-sm font-medium text-slate-900">
              {toast.title}
            </p>
            {toast.message && (
              <p className="mt-1 text-sm text-slate-600">
                {toast.message}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="
              flex-shrink-0 p-1 rounded-md text-slate-400
              hover:text-slate-500 hover:bg-white/50
              focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
              transition-colors duration-150
            "
            aria-label="Dismiss notification"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

// Toast Container (renders all active toasts)
interface ToastContainerProps {
  position?: ToastPosition;
  toasts: ToastData[];
  onDismiss: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({
  position = 'top-right',
  toasts,
  onDismiss,
}) => {
  const positionStyles: Record<ToastPosition, string> = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  };

  if (toasts.length === 0) return null;

  return (
    <Portal.Root>
      <div
        className={`fixed z-tooltip pointer-events-none ${positionStyles[position]}`}
        aria-label="Notifications"
      >
        <div className="flex flex-col gap-3">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
          ))}
        </div>
      </div>
    </Portal.Root>
  );
};

// Provider props
export interface ToastProviderProps {
  /** Toast position on screen */
  position?: ToastPosition;
  /** Maximum number of visible toasts */
  maxToasts?: number;
  children: ReactNode;
}

/**
 * ToastProvider Component
 * 
 * Provides toast notification functionality to the application.
 * Wrap your app with this provider to enable toast notifications.
 * 
 * @example
 * // In your root layout
 * <ToastProvider position="top-right">
 *   {children}
 * </ToastProvider>
 * 
 * // In any component
 * const { toast, success, error } = useToast();
 * success('Profile saved', 'Your changes have been saved.');
 */
export const ToastProvider: React.FC<ToastProviderProps> = ({
  position = 'top-right',
  maxToasts = 5,
  children,
}) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  // Add a new toast
  const addToast = useCallback((options: ToastOptions): string => {
    const id = generateId();
    const newToast: ToastData = {
      id,
      type: options.type || 'info',
      title: options.title,
      message: options.message,
      duration: options.duration,
    };

    setToasts((prev) => {
      const updated = [newToast, ...prev];
      // Limit the number of visible toasts
      return updated.slice(0, maxToasts);
    });

    return id;
  }, [maxToasts]);

  // Dismiss a specific toast
  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Dismiss all toasts
  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  // Convenience methods for different toast types
  const success = useCallback(
    (title: string, message?: string) => addToast({ type: 'success', title, message }),
    [addToast]
  );

  const error = useCallback(
    (title: string, message?: string) => addToast({ type: 'error', title, message }),
    [addToast]
  );

  const warning = useCallback(
    (title: string, message?: string) => addToast({ type: 'warning', title, message }),
    [addToast]
  );

  const info = useCallback(
    (title: string, message?: string) => addToast({ type: 'info', title, message }),
    [addToast]
  );

  const contextValue: ToastContextValue = {
    toasts,
    toast: addToast,
    success,
    error,
    warning,
    info,
    dismiss,
    dismissAll,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer position={position} toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
};

/**
 * useToast Hook
 * 
 * Hook to access toast notification functionality.
 * 
 * @example
 * const { success, error, toast } = useToast();
 * 
 * // Show a success toast
 * success('Changes saved!');
 * 
 * // Show an error toast with message
 * error('Failed to save', 'Please try again later.');
 * 
 * // Show a custom toast
 * toast({ type: 'warning', title: 'Low storage', duration: 10000 });
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Also export individual components for flexibility
export { ToastContainer, ToastItem };

export default ToastProvider;
