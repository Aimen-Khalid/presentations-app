'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Presentation } from './types/presentation';
import { presentations } from './data';

const allAuthors = [...new Set(presentations.map(p => p.author))].sort();

function cardVariant(theme?: 'cream' | 'dark') {
  return theme === 'cream' ? 'light' : 'dark';
}

export default function HomePage() {
  // The home page uses the dark look, the app's default.
  useEffect(() => {
    document.body.classList.add('theme-dark');
    return () => { document.body.classList.remove('theme-dark'); };
  }, []);

  const [query, setQuery] = useState('');
  const [authorFilter, setAuthorFilter] = useState('all');

  const groups = useMemo(() => {
    const filtered = presentations.filter(p =>
      p.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (authorFilter === 'all' || p.author === authorFilter)
    );
    const byAuthor = new Map<string, Presentation[]>();
    for (const p of filtered) {
      const list = byAuthor.get(p.author) ?? [];
      list.push(p);
      byAuthor.set(p.author, list);
    }
    return [...byAuthor.entries()];
  }, [query, authorFilter]);

  return (
    <div className="picker-page">
      <div className="picker-wrap">
        <div className="picker-header">
          <div className="picker-logo">Aimen Khalid</div>
          <h1 className="picker-title">Presentations</h1>
          <p className="picker-subtitle">Click any card to open. Press E in a deck to edit it.</p>
          <div className="picker-build-links">
            <Link href="/new" className="picker-build-link">New deck →</Link>
            <Link href="/dashboard" className="picker-build-link picker-build-link--quiet">Form builder</Link>
          </div>
          <div className="picker-controls">
            <input
              type="search"
              className="picker-search"
              placeholder="Search presentations by title…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <select
              className="picker-author-filter"
              value={authorFilter}
              onChange={e => setAuthorFilter(e.target.value)}
              aria-label="Filter by author"
            >
              <option value="all">All authors</option>
              {allAuthors.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
        {groups.length === 0 && (
          <p className="picker-empty">No presentations match your search.</p>
        )}
        {groups.map(([author, items]) => (
          <div key={author} className="picker-author-group">
            <h2 className="picker-author-name">{author}</h2>
            <div className="picker-grid">
              {items.map(p => (
                <Link
                  key={p.slug}
                  href={`/${p.slug}`}
                  className={`picker-card picker-card--${cardVariant(p.theme)}`}
                >
                  <div className="picker-card-emoji">{p.emoji}</div>
                  <div className="picker-card-tag">{p.tag}</div>
                  <h2 className="picker-card-title">{p.title}</h2>
                  <p className="picker-card-desc">{p.description}</p>
                  <div className="picker-card-footer">
                    <span className="picker-card-author">👤 {p.author}</span>
                    <span className="picker-card-cta">Open →</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
