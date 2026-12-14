import { useEffect, useRef } from 'react';
import { JunaLogo } from '@/components/ui';
import { AdminNavContent } from './AdminNavContent';

export interface AdminDrawerProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminDrawer({ id, isOpen, onClose }: AdminDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog) return;

    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }

      if (scroller && typeof scroller.scrollTo === 'function') {
        const supportsInitialTarget =
          typeof CSS !== 'undefined' &&
          typeof CSS.supports === 'function' &&
          CSS.supports('scroll-initial-target', 'nearest');

        if (!supportsInitialTarget) {
          scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              scroller.scrollTo({ left: 0, behavior: 'auto' });
            });
          });
        } else {
          scroller.scrollTo({ left: 0, behavior: 'auto' });
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      previousFocusRef.current?.focus();
    }
  }, [isOpen]);

  // Backdrop opacity fallback when CSS scroll-driven animations are not supported
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!isOpen || !dialog || !scroller || !sheet) return;

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()');

    if (supportsScrollTimeline) return;

    dialog.style.setProperty('--drawer-backdrop', '1');
    const handleScroll = () => {
      if (sheet.offsetWidth <= 0) return;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
      dialog.style.setProperty('--drawer-backdrop', String(ratio));
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, [isOpen]);

  // Close drawer automatically if user swipes the sheet completely out of view
  useEffect(() => {
    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    if (!isOpen || !dialog || !sheet || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const visibleThreshold = window.innerWidth > 0 ? 1 / window.innerWidth : 0.01;
    let hasBeenVisible = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio >= 0.99) {
          hasBeenVisible = true;
        } else if (hasBeenVisible && entry.intersectionRatio < visibleThreshold) {
          onCloseRef.current();
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] },
    );

    observer.observe(sheet);
    return () => observer.disconnect();
  }, [isOpen]);

  // Handle native Escape key (`cancel` event on <dialog>)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };

    dialog.addEventListener('cancel', handleCancel);
    return () => dialog.removeEventListener('cancel', handleCancel);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-label="Navigation administration"
      className="admin-drawer lg:hidden"
      onClick={(event) => {
        if (sheetRef.current && !sheetRef.current.contains(event.target as Node)) {
          onClose();
        }
      }}
    >
      <div ref={scrollerRef} className="admin-drawer-scroller">
        <div
          ref={sheetRef}
          className="admin-drawer-sheet border-r border-border shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-divider px-lg py-md">
            <JunaLogo size={32} showWordmark subtitle="Administration" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le menu"
              autoFocus
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg text-text-secondary hover:bg-surface-grey hover:text-text-primary"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-lg">
            <AdminNavContent
              onNavigate={onClose}
              navAriaLabel="Sections administration mobile"
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
