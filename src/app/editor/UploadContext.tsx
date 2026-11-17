'use client';
// Lets picture fields deep inside a form take an upload without every form
// component passing it down. Developer mode provides it; the dashboard does not,
// so its picture fields stay plain text boxes.
import { createContext } from 'react';

/** Takes a file, keeps it for the next save, and resolves to its deck path. */
export const UploadContext = createContext<((file: File) => Promise<string>) | null>(null);
