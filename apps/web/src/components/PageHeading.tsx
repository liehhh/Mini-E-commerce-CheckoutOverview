import { useEffect, useRef, type ReactNode } from 'react';
import { useOutletContext } from 'react-router';

// The page's h1. It takes focus after a navigation, so screen readers announce
// the new page and Tab continues from its top. The first page the browser loads
// already starts there, so it is left alone.
export function PageHeading({ children }: { children: ReactNode }) {
  const hasNavigated = useOutletContext<boolean>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (hasNavigated) {
      // ScrollRestoration decides the scroll position.
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [hasNavigated]);

  return (
    <h1 ref={headingRef} tabIndex={-1}>
      {children}
    </h1>
  );
}
