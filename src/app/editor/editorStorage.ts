// What developer mode keeps in this browser, in the same IndexedDB as the
// dashboard's drafts.
//
// draft      Unsaved changes, so a closed tab or a reload loses nothing.
// published  The last successful save, kept until the live site has caught up.
//            A save takes about a minute to go live, and reloading in that
//            window would otherwise show the old deck as if the save had failed.
import type { Presentation } from '../types/presentation';
import { get, set, del } from '../dashboard/storage';

/** Uploaded files not yet live on the site, by deck path, as data URLs. */
export type Uploads = Record<string, string>;

export interface EditorDraft {
  deck: Presentation;
  uploads: Uploads;
  /** The slug of the deck as last saved, if it has been saved. */
  savedSlug?: string;
  savedAt: string;
}

export interface PublishedSave {
  deck: Presentation;
  uploads: Uploads;
  savedAt: string;
}

const draftKey = (slug: string) => `devmode-draft:${slug}`;
const publishedKey = (slug: string) => `devmode-published:${slug}`;

export const loadEditorDraft = (key: string) => get<EditorDraft>(draftKey(key));
export const saveEditorDraft = (key: string, draft: EditorDraft) => set(draftKey(key), draft);
export const deleteEditorDraft = (key: string) => del(draftKey(key));

export const loadPublished = (slug: string) => get<PublishedSave>(publishedKey(slug));
export const savePublished = (slug: string, save: PublishedSave) => set(publishedKey(slug), save);
export const deletePublished = (slug: string) => del(publishedKey(slug));
