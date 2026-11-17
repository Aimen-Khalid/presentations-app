// Saves a deck from developer mode by committing it to GitHub.
//
// The deck goes to src/app/data/decks/<slug>.json and any newly uploaded
// pictures to public/<folder>/, all in one commit on main. Netlify is linked to
// the repo, so that push republishes the site with the change.
//
// Behind the same password as the rest of the site: the edge gate refuses
// requests without the sign-in cookie, and this checks the cookie again itself.
//
// Environment variables on the Netlify project (scope: Functions):
//   SITE_PASSWORD        the site password (shared with the gate)
//   DECKS_GITHUB_TOKEN   fine-grained token for this repo, Contents read/write
//   DECKS_GITHUB_REPO    optional, owner/name; defaults to the repo below
import type { Config } from '@netlify/functions';
import { isSignedIn } from '../lib/access.ts';
import { validateSaveRequest, deckPath, deckFileContents, type SaveRequest } from '../../src/app/editor/validate.ts';

const DEFAULT_REPO = 'Aimen-Khalid/presentations-app';
const BRANCH = 'main';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function github(token: string, repo: string) {
  return async function call<T>(method: string, route: string, body?: unknown): Promise<T> {
    const res = await fetch(`https://api.github.com/repos/${repo}${route}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'presentations-app-save',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new GitHubError(res.status, `${method} ${route} → ${res.status} ${detail.slice(0, 300)}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
  };
}

async function commitSave(token: string, repo: string, save: SaveRequest, updatedAt: string): Promise<string> {
  const call = github(token, repo);
  const { deck, previousSlug, files } = save;

  // Blobs first: they do not depend on where main is, so a retry reuses them.
  const deckBlob = await call<{ sha: string }>('POST', '/git/blobs', {
    content: deckFileContents(deck, updatedAt),
    encoding: 'utf-8',
  });
  const fileBlobs = [];
  for (const file of files) {
    const blob = await call<{ sha: string }>('POST', '/git/blobs', { content: file.base64, encoding: 'base64' });
    fileBlobs.push({ path: file.path, sha: blob.sha });
  }

  const what = previousSlug && previousSlug !== deck.slug
    ? `Rename deck ${previousSlug} to ${deck.slug}`
    : `Update deck ${deck.slug}`;
  const message = `${what} from developer mode${files.length ? `\n\nAdds ${files.map(f => f.path).join(', ')}` : ''}`;

  // Someone else may push between reading main and moving it. Try twice.
  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await call<{ object: { sha: string } }>('GET', `/git/ref/heads/${BRANCH}`);
    const head = ref.object.sha;
    const headCommit = await call<{ tree: { sha: string } }>('GET', `/git/commits/${head}`);

    const tree: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string | null }> = [
      { path: deckPath(deck.slug), mode: '100644', type: 'blob', sha: deckBlob.sha },
      ...fileBlobs.map(f => ({ path: f.path, mode: '100644' as const, type: 'blob' as const, sha: f.sha })),
    ];
    if (previousSlug && previousSlug !== deck.slug) {
      // Only a JSON deck can be removed; a deck written as TypeScript stays put.
      const exists = await call('GET', `/contents/${deckPath(previousSlug)}?ref=${head}`)
        .then(() => true, (e: unknown) => (e instanceof GitHubError && e.status === 404 ? false : Promise.reject(e)));
      if (exists) tree.push({ path: deckPath(previousSlug), mode: '100644', type: 'blob', sha: null });
    }

    const newTree = await call<{ sha: string }>('POST', '/git/trees', { base_tree: headCommit.tree.sha, tree });
    // No author given: GitHub records the commit as the token's owner.
    const commit = await call<{ sha: string }>('POST', '/git/commits', {
      message,
      tree: newTree.sha,
      parents: [head],
    });
    try {
      await call('PATCH', `/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false });
      return commit.sha;
    } catch (e) {
      if (attempt === 0 && e instanceof GitHubError && e.status === 422) continue;
      throw e;
    }
  }
  throw new GitHubError(409, 'main kept moving during the save');
}

export default async (request: Request) => {
  if (request.method !== 'POST') return json({ ok: false, error: 'Use POST.' }, 405);

  const password = Netlify.env.get('SITE_PASSWORD') ?? '';
  if (!(await isSignedIn(request, password))) {
    return json({ ok: false, error: 'Sign in first.' }, 401);
  }

  const token = Netlify.env.get('DECKS_GITHUB_TOKEN') ?? '';
  if (!token) {
    return json({ ok: false, error: 'Saving is not set up yet: the GitHub token is missing from the Netlify project.' }, 503);
  }
  const repo = Netlify.env.get('DECKS_GITHUB_REPO') || DEFAULT_REPO;

  const parsed = validateSaveRequest(await request.json().catch(() => undefined));
  if ('error' in parsed) return json({ ok: false, error: parsed.error }, 400);

  const updatedAt = new Date().toISOString();
  try {
    const commit = await commitSave(token, repo, parsed, updatedAt);
    return json({ ok: true, commit, updatedAt, url: `/${parsed.deck.slug}/` });
  } catch (e) {
    console.error('save-deck failed', e instanceof Error ? e.message : e);
    if (e instanceof GitHubError && (e.status === 401 || e.status === 403)) {
      return json({ ok: false, error: 'GitHub refused the save. The access token may have expired or lost access to the repo.' }, 502);
    }
    if (e instanceof GitHubError && e.status === 404) {
      return json({ ok: false, error: 'GitHub could not find the repo. Check the token has access to it.' }, 502);
    }
    return json({ ok: false, error: 'The save did not reach GitHub. Try again in a moment; your changes are kept in this browser.' }, 502);
  }
};

export const config: Config = { path: '/api/save-deck', method: 'POST' };
