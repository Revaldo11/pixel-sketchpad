import { useEffect, useState } from 'react';
import type { ChangeCategory, ChangelogPort, ChangelogRelease } from '../../application/ports';
import { changelogView, releaseDate } from '../../application/use-cases/changelog';
import { useDialog } from './Dialogs';

const COLORS: Record<ChangeCategory, string> = {
  Added: '#2a5f9e', Changed: '#f8d34c', Fixed: '#f28b3c', Performance: '#5ec2e8', Security: '#7d1f2b',
};
const CHIPS: (ChangeCategory | null)[] = [null, ...(Object.keys(COLORS) as ChangeCategory[])];
const BUMPS = [
  ['MAJOR', '1.x.x becomes 2.0.0. Contains changes that are not compatible with older versions.'],
  ['MINOR', '1.0.x becomes 1.1.0. New features that stay compatible.'],
  ['PATCH', '1.0.0 becomes 1.0.1. Bug fixes only.'],
];

export function ChangelogDialog({ changelog, open, onClose }: { changelog: ChangelogPort; open: boolean; onClose: () => void }) {
  const ref = useDialog(open);
  const [releases, setReleases] = useState<ChangelogRelease[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<ChangeCategory | null>(null);

  useEffect(() => {
    if (!open) return;
    let stale = false;
    setReleases(null); setFailed(false);
    changelog.list().then(
      (r) => { if (!stale) setReleases(r); },
      () => { if (!stale) setFailed(true); },
    );
    return () => { stale = true; };
  }, [changelog, open, attempt]);

  const view = releases && changelogView(releases, filter);

  return (
    // The close event fires late: ignore one that lands after the dialog was reopened.
    <dialog ref={ref} className="cl" aria-labelledby="clT" onClose={(e) => { if (!e.currentTarget.open) onClose(); }}>
      <div className="clwrap">
        <button className="btn clclose" onClick={onClose}>Close</button>

        <header className="clhead">
          <div className="clintro">
            <p className="clpx">PIXEL SKETCHPAD · RELEASE HISTORY</p>
            <h1 id="clT"><i />Changelog</h1>
            <p>All notable changes, recorded by version. The format follows Keep a Changelog and Semantic Versioning.</p>
          </div>
          <div className="clpanel clhero">
            <div>
              <svg width="112" height="112" viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Pixel heart sprite">
                <path fill="#d8463a" d="M2 4h4v1H2zM10 4h4v1h-4zM1 5h14v4H1zM2 9h12v1H2zM3 10h10v1H3zM4 11h8v1H4zM5 12h6v1H5zM6 13h4v1H6zM7 14h2v1H7z" />
                <path fill="#fbf6ea" d="M3 6h2v2H3z" />
                <path fill="#7d1f2b" d="M6 5h4v1H6zM12 9h2v1h-2z" />
              </svg>
            </div>
            {view && <p className="clpx"><span>LATEST {view.latest || '–'}</span><span>{view.total} RELEASES</span></p>}
          </div>
        </header>

        <nav className="clfilter" aria-label="Category filter">
          <span className="clpx">Filter</span>
          {CHIPS.map((c) => (
            <button key={c ?? 'all'} className="btn" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c ?? 'All'}</button>
          ))}
          {view && <span className="clpx clcount" role="status">Showing {view.releases.length} of {view.all}</span>}
        </nav>

        <div className="cllist" aria-busy={!view && !failed}>
          {failed ? (
            <div className="clmsg" role="alert">
              <p>Could not load the changelog.</p>
              <button className="btn" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
            </div>
          ) : !view ? (
            [0, 1, 2].map((i) => <div key={i} className="clcard clskel" aria-hidden="true" />)
          ) : view.releases.length === 0 ? (
            <p className="clmsg">{view.all === 0 ? 'No releases yet.' : 'No changes in this category.'}</p>
          ) : view.releases.map((r) => (
            <section key={r.version} className={r.releasedAt === null ? 'clcard draft' : 'clcard'}>
              <div className="clpanel clver">
                <b>{r.version}</b>
                <span>{releaseDate(r.releasedAt)}</span>
                <div>
                  <span className="cltag">{r.kind}</span>
                  {r.version === view.latest && <span className="cltag new">LATEST</span>}
                </div>
              </div>
              <div className="clbody">
                <h2>{r.summary}</h2>
                {r.groups.map((g) => (
                  <div key={g.category} className="clgroup" style={{ '--cat': COLORS[g.category] } as React.CSSProperties}>
                    <h3><i />{g.category}<span>× {g.items.length}</span></h3>
                    <ul>
                      {g.items.map((it, n) => (
                        <li key={n}><i /><span>{it.text}</span>{it.ref && <kbd>{it.ref}</kbd>}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="clfoot">
          {BUMPS.map(([name, text]) => <div key={name}><b>{name}</b><p>{text}</p></div>)}
        </footer>
      </div>
    </dialog>
  );
}
