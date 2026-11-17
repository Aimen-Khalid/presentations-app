'use client';
import { useEffect, useState } from 'react';

/**
 * The pictures and clips already sitting in this deck's own public folder.
 *
 * Served by a route that only answers on your own machine, so on the deployed
 * site this comes back empty and the picture fields quietly become plain text
 * boxes. That is the intended fallback, not a failure.
 */
export function useImageList(): string[] {
  const [files, setFiles] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    fetch('/api/dashboard/images')
      .then(r => (r.ok ? r.json() : { files: [] }))
      .then(d => { if (live) setFiles(Array.isArray(d.files) ? d.files : []); })
      .catch(() => { /* Deployed, or the route is off. Plain text box it is. */ });
    return () => { live = false; };
  }, []);

  return files;
}
