import { useEffect, useState, type FormEvent } from 'react';
import type { GalleryPort } from '../../application/ports';
import { useDialog } from './Dialogs';
import { Icon } from './Icon';

export type AuthMode = 'login' | 'signup';

/** Whether the form can be sent. */
export function authReady(mode: AuthMode, email: string, pw: string, confirm: string): boolean {
  return /^\S+@\S+\.\S+$/.test(email.trim()) && (mode === 'login' ? pw.length > 0 : pw.length >= 8 && pw === confirm);
}

const DONE = {
  login: { tag: 'WELCOME BACK', title: 'Good to see you again', text: 'Your sketches are saved and ready to continue.' },
  signup: { tag: 'ACCOUNT READY', title: 'Your account is ready', text: 'Your canvas is waiting. Time to draw your first sprite.' },
  confirm: {
    tag: 'ALMOST THERE', title: 'Check your inbox',
    text: 'Open the confirmation link we emailed you to finish signing up. No email? You may already have an account, so try logging in.',
  },
  link: { tag: 'LINK SENT', title: 'Check your inbox', text: 'Open the sign-in link we emailed you.' },
};

/** `onClose` gets true when the login or sign-up went through, so the caller can move on to the editor.
 *  With `onSignedIn`, a new session goes straight there instead of showing the welcome screen. */
export function AuthDialog({ gallery, open, onClose, onSignedIn }: {
  gallery: GalleryPort; open: boolean; onClose: (finished: boolean) => void; onSignedIn?: () => void;
}) {
  const ref = useDialog(open);
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<keyof typeof DONE | null>(null);
  useEffect(() => { if (open) { setMode('login'); setDone(null); setShowPw(false); setError(''); } }, [open]);

  const signup = mode === 'signup';
  const match = pw === confirm;
  const can = authReady(mode, email, pw, confirm) && !busy;
  const close = () => onClose(done !== null);
  const switchTo = (m: AuthMode) => { setMode(m); setError(''); };
  const sendLink = async () => {
    setBusy(true); setError('');
    try { await gallery.signIn(email.trim()); setDone('link'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); }
    setBusy(false);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!can) return;
    setBusy(true); setError('');
    try {
      let session = true;
      if (signup) session = await gallery.signUp(email.trim(), pw);
      else await gallery.signInWithPassword(email.trim(), pw);
      setPw(''); setConfirm('');
      if (session && onSignedIn) onSignedIn();
      else setDone(!signup ? 'login' : session ? 'signup' : 'confirm');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); }
    setBusy(false);
  };

  return (
    // The close event fires late: ignore one that lands after the dialog was reopened.
    <dialog ref={ref} className="soft auth" aria-labelledby="auT" onClose={(e) => { if (open && !e.currentTarget.open) close(); }}
      onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="authIn">
        <button className="btn close" aria-label="Close dialog" onClick={close}><Icon name="close" /></button>
        {done ? (
          <div className="authDone" role="status">
            <div className="onbScreen"><Icon name="check" /><p>{DONE[done].tag}</p></div>
            <h2 id="auT">{DONE[done].title}</h2>
            <p>{DONE[done].text}</p>
            <button className="btn primary" onClick={close}>Start drawing</button>
          </div>
        ) : (
          <>
            <h2 id="auT">{signup ? 'Create a new account' : 'Log in to your account'}</h2>
            <p>{signup ? 'Sign up to save your art and pick it up anywhere.' : 'Pick up the sketch you left behind.'}</p>
            <div className={`authTabs${signup ? ' right' : ''}`}>
              <button aria-pressed={!signup} disabled={busy} onClick={() => switchTo('login')}>Login</button>
              <button aria-pressed={signup} disabled={busy} onClick={() => switchTo('signup')}>Sign up</button>
            </div>
            <form onSubmit={submit} noValidate>
              <div className="authField">
                <label htmlFor="auEmail">Email</label>
                <input id="auEmail" type="email" autoComplete="email" placeholder="name@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="authField">
                <div><label htmlFor="auPw">Password</label>
                  <button type="button" className="authLink" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)}>{showPw ? 'Hide' : 'Show'}</button></div>
                <input id="auPw" type={showPw ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 8 characters' : 'Enter your password'} value={pw} onChange={(e) => setPw(e.target.value)} />
              </div>
              <div className={`authMore${signup ? ' on' : ''}`} inert={!signup}>
                <div>
                  <div className="authField">
                    <label htmlFor="auCf">Confirm password</label>
                    <input id="auCf" type={showPw ? 'text' : 'password'} autoComplete="new-password" placeholder="Retype your password"
                      aria-invalid={!!confirm && !match} aria-describedby="auHint" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                    <span id="auHint" className={`authHint${match ? '' : ' bad'}`} aria-live="polite">{confirm && (match ? 'Passwords match' : 'Passwords don’t match')}</span>
                  </div>
                </div>
              </div>
              {error && <p className="authHint bad" role="alert">{error}</p>}
              <button className="btn primary" disabled={!can}>{signup ? 'Create account' : 'Log in'}</button>
              {!signup && (
                <button type="button" className="authLink" disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())} onClick={sendLink}>Email me a sign-in link instead</button>
              )}
            </form>
            <p className="authSwitch">{signup ? 'Already have an account?' : 'Don’t have an account?'}{' '}
              <button className="authLink" disabled={busy} onClick={() => switchTo(signup ? 'login' : 'signup')}>{signup ? 'Login' : 'Sign up'}</button></p>
          </>
        )}
      </div>
    </dialog>
  );
}
