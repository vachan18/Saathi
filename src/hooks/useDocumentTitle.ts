import { useEffect } from 'react';

/**
 * Updates the browser document title for route-level screen reader orientation.
 */
export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = `${pageTitle} | SAATHI 30`;
  }, [pageTitle]);
}
