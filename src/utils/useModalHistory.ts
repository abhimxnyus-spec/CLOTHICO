import { useEffect, useRef } from 'react';

/**
 * Syncs a modal/lightbox open state with browser history so pressing the
 * mobile hardware/gesture Back button closes the overlay instead of
 * navigating away from the current page.
 */
export function useModalHistory(
  isOpen: boolean,
  onClose: () => void,
  modalId: string
): void {
  const pushedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    // Push a lightweight state entry only if not already on this modal entry
    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};

    if (currentState.clothicoModal !== modalId) {
      window.history.pushState(
        { ...currentState, clothicoModal: modalId },
        '',
        window.location.href
      );
      pushedRef.current = true;
    }

    const handlePopState = () => {
      if (!pushedRef.current) return;
      const st =
        window.history.state && typeof window.history.state === 'object'
          ? (window.history.state as Record<string, unknown>)
          : {};
      if (st.clothicoModal !== modalId) {
        pushedRef.current = false;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (pushedRef.current) {
        pushedRef.current = false;
        const st =
          window.history.state && typeof window.history.state === 'object'
            ? (window.history.state as Record<string, unknown>)
            : {};
        if (st.clothicoModal === modalId) {
          window.history.back();
        }
      }
    };
  }, [isOpen, modalId]);
}
