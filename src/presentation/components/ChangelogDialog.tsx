import { useEffect, useState } from 'react';
import type { ChangeCategory, ChangelogPort, ChangelogRelease } from '../../application/ports';
import { changelogView, releaseDate } from '../../application/use-cases/changelog';
import { useDialog } from './Dialogs';

const COLORS: Record<ChangeCategory, string> = {
  Added: '#2a5f9e', Changed: '#f8d34c', Fixed: '#f28b3c', Performance: '#5ec2e8', Security: '#7d1f2b',
};
const CHIPS: (ChangeCategory | null)[] = [null, ...(Object.keys(COLORS) as ChangeCategory[])];
const BUMPS = [
  ['MAJOR', '1.x.x menjadi 2.0.0. Ada perubahan yang tidak kompatibel dengan versi lama.'],
  ['MINOR', '1.0.x menjadi 1.1.0. Fitur baru yang tetap kompatibel.'],
  ['PATCH', '1.0.0 menjadi 1.0.1. Hanya perbaikan bug.'],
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
        <button className="btn clclose" onClick={onClose}>Tutup</button>

        <header className="clhead">
          <div className="clintro">
            <p className="clpx">PIXEL SKETCHPAD · RIWAYAT RILIS</p>
            <h1 id="clT"><i />Changelog</h1>
            <p>Semua perubahan penting, dicatat per versi. Format mengikuti Keep a Changelog dan Semantic Versioning.</p>
          </div>
          <div className="clpanel clhero">
            <div>
              <svg width="112" height="112" viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Sprite hati piksel">
                <path fill="#d8463a" d="M2 4h4v1H2zM10 4h4v1h-4zM1 5h14v4H1zM2 9h12v1H2zM3 10h10v1H3zM4 11h8v1H4zM5 12h6v1H5zM6 13h4v1H6zM7 14h2v1H7z" />
                <path fill="#fbf6ea" d="M3 6h2v2H3z" />
                <path fill="#7d1f2b" d="M6 5h4v1H6zM12 9h2v1h-2z" />
              </svg>
            </div>
            {view && <p className="clpx"><span>TERBARU {view.latest || '–'}</span><span>{view.total} RILIS</span></p>}
          </div>
        </header>

        <nav className="clfilter" aria-label="Filter kategori">
          <span className="clpx">Filter</span>
          {CHIPS.map((c) => (
            <button key={c ?? 'all'} className="btn" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c ?? 'Semua'}</button>
          ))}
          {view && <span className="clpx clcount" role="status">Menampilkan {view.releases.length} dari {view.all}</span>}
        </nav>

        <div className="cllist" aria-busy={!view && !failed}>
          {failed ? (
            <div className="clmsg" role="alert">
              <p>Changelog gagal dimuat.</p>
              <button className="btn" onClick={() => setAttempt((n) => n + 1)}>Coba lagi</button>
            </div>
          ) : !view ? (
            [0, 1, 2].map((i) => <div key={i} className="clcard clskel" aria-hidden="true" />)
          ) : view.releases.length === 0 ? (
            <p className="clmsg">{view.all === 0 ? 'Belum ada rilis.' : 'Tidak ada perubahan untuk kategori ini.'}</p>
          ) : view.releases.map((r) => (
            <section key={r.version} className={r.releasedAt === null ? 'clcard draft' : 'clcard'}>
              <div className="clpanel clver">
                <b>{r.version}</b>
                <span>{releaseDate(r.releasedAt)}</span>
                <div>
                  <span className="cltag">{r.kind}</span>
                  {r.version === view.latest && <span className="cltag new">TERBARU</span>}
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
