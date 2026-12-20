import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ArtworkSummary, GalleryPort } from '../../application/ports';
import { useApp } from '../hooks/context';
import { useDialog } from './Dialogs';

export function GalleryDialog({ gallery, open, onClose }: { gallery: GalleryPort; open: boolean; onClose: () => void }) {
  const { store } = useApp();
  const ref = useDialog(open);
  const [user, setUser] = useState<string | null>(null);
  const [items, setItems] = useState<ArtworkSummary[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => gallery.onUser((u) => setUser(u)), [gallery]);
  useEffect(() => { setItems([]); setCurrentId(null); setName(''); setMessage(''); }, [user]);

  /** One request at a time; failures show inside the dialog because it covers the toast. */
  const run = useCallback(async (task: () => Promise<void>) => {
    setBusy(true); setError(''); setMessage('');
    try { await task(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  }, []);
  const refresh = useCallback(async () => setItems(await gallery.list()), [gallery]);
  useEffect(() => { if (open && user) void run(refresh); }, [open, user, run, refresh]);

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => { await gallery.signIn(email.trim()); setMessage('Check your inbox for the sign-in link.'); });
  };
  const project = () => { const s = store.getState(); return [s.doc, s.settings] as const; };
  const saveNew = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      setCurrentId(await gallery.create(name.trim(), ...project()));
      setName('');
      await refresh();
      setMessage('Saved.');
    });
  };
  const current = items.find((i) => i.id === currentId);

  return (
    <dialog ref={ref} aria-labelledby="galT" onClose={onClose}>
      <h2 id="galT">Gallery</h2>
      <div className="gal">
        {!user ? (
          <form onSubmit={signIn}>
            <input type="email" required aria-label="Email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn primary" disabled={busy}>Email me a link</button>
          </form>
        ) : (
          <>
            <form onSubmit={saveNew}>
              <input required maxLength={60} pattern=".*\S.*" aria-label="Artwork name" placeholder="Artwork name" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn primary" disabled={busy}>Save as new</button>
            </form>
            {current && (
              <button className="btn" disabled={busy} onClick={() => run(async () => { await gallery.update(current.id, ...project()); await refresh(); setMessage('Saved.'); })}>
                Save to “{current.name}”
              </button>
            )}
            {items.length === 0 && !busy && !error && <p>No saved artworks yet.</p>}
            <ul>
              {items.map((i) => (
                <li key={i.id}>
                  <span>{i.name}<small>{new Date(i.updatedAt).toLocaleString()}</small></span>
                  <button className="btn" disabled={busy} aria-label={`Open ${i.name}`} onClick={() => {
                    if (!confirm(`Open “${i.name}”? It replaces the drawing on the canvas.`)) return;
                    void run(async () => { store.openProject(await gallery.load(i.id)); setCurrentId(i.id); onClose(); });
                  }}>Open</button>
                  <button className="btn" disabled={busy} aria-label={`Delete ${i.name}`} onClick={() => {
                    if (!confirm(`Delete “${i.name}” from the cloud? This cannot be undone.`)) return;
                    void run(async () => { await gallery.remove(i.id); await refresh(); });
                  }}>Delete</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </div>
      <div className="bar" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        {user && <button className="btn" disabled={busy} onClick={() => run(() => gallery.signOut())}>Sign out</button>}
        <button className="btn" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

/** Confirms once that the email link signed the user in. */
export function SignedInDialog({ gallery }: { gallery: GalleryPort }) {
  const [email, setEmail] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const ref = useDialog(gallery.fromEmailLink && !!email && !dismissed);
  useEffect(() => gallery.onUser(setEmail), [gallery]);
  return (
    <dialog ref={ref} aria-labelledby="inT" onClose={() => setDismissed(true)}>
      <h2 id="inT">You’re signed in</h2>
      <p>Signed in as {email}. You can now save your drawings from Gallery.</p>
      <div className="bar" style={{ justifyContent: 'flex-end' }}>
        <button className="btn primary" onClick={() => setDismissed(true)}>OK</button>
      </div>
    </dialog>
  );
}
