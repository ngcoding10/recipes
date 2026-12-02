import { useEffect, useState } from 'react';
import { signOutNow } from '../lib/firebase';
import { useAccount } from '../lib/useAccount';
import { clearDeviceData, deleteMyPantryData, listSaved } from '../lib/store';
import { usePantry } from '../lib/usePantry';
import { GoogleSignInButton } from './AiAccess';

type Theme = 'system' | 'light' | 'dark';
function applyTheme(t: Theme) {
  try { if (t === 'system') localStorage.removeItem('pantry.theme'); else localStorage.setItem('pantry.theme', t); } catch { /* ignore */ }
  if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}

export function AccountCard() {
  // The Account page is where people manage sign-in, so it checks with Firebase straight away.
  const { account, ready, enabled } = useAccount(true);
  const { items } = usePantry();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [savedCount, setSavedCount] = useState<number | null>(null);

  useEffect(() => { listSaved(account?.uid ?? null).then((l) => setSavedCount(l.length)).catch(() => setSavedCount(null)); }, [account?.uid]);

  const act = async (fn: () => Promise<void>, ok = '') => {
    setBusy(true); setErr(''); setMsg('');
    try { await fn(); if (ok) setMsg(ok); } catch (e: any) { setErr(e?.message ?? 'Something went wrong.'); } finally { setBusy(false); }
  };

  if (!enabled) {
    return (
      <div>
        <h2 className="section-title">Google sign-in</h2>
        <p className="tools__muted">Sign-in is not set up yet on this site. Everything else still works: your pantry and saved recipes are kept on this device. The AI features (new recipes and the AI label check) need a sign-in, so they are switched off for now.</p>
      </div>
    );
  }
  if (!ready) return <p className="tools__muted"><span className="spinner spinner--dark" /> Checking sign-in…</p>;
  if (!account) {
    return (
      <div>
        <h2 className="section-title">Sign in</h2>
        <p className="tools__muted" style={{ marginTop: 0 }}>Sign in with Google to keep your pantry and saved recipes on every device, and to use the AI features (free, with a daily limit).</p>
        <GoogleSignInButton large />
        {msg && <p className="notice notice--green" style={{ marginTop: '0.75rem' }}>{msg}</p>}
        <p className="tools__hint">We store your Google name and email (from Google), your pantry list and the recipes you save. Nothing else. See the <a href="../privacy/">privacy page</a>.</p>
      </div>
    );
  }
  const initial = (account.name || account.email || '?').slice(0, 1).toUpperCase();
  return (
    <div>
      <div className="account__who">
        <span className="account__avatar" aria-hidden="true">{account.photo ? <img src={account.photo} alt="" referrerPolicy="no-referrer" /> : initial}</span>
        <div><div className="account__name">{account.name || 'Signed in'}</div><div className="account__email">{account.email}</div></div>
      </div>
      <p className="tools__muted">{items.length} pantry item{items.length === 1 ? '' : 's'} and {savedCount ?? '…'} saved recipe{savedCount === 1 ? '' : 's'} in your account.</p>
      <div className="tools__actions">
        <button className="btn btn--outline" onClick={() => act(signOutNow, 'Signed out.')} disabled={busy}>Sign out</button>
        <button className="btn btn--ghost" disabled={busy} onClick={() => {
          if (!confirm('Delete your pantry and every saved recipe from your account? This cannot be undone.')) return;
          act(async () => {
            const { accountDeleted } = await deleteMyPantryData();
            clearDeviceData();
            setSavedCount(0);
            setMsg(accountDeleted
              ? 'Your Pantry data was deleted. You use no other app with this sign-in, so the sign-in was removed too.'
              : 'Your Pantry data was deleted. You are still signed in, because another app uses this sign-in.');
          });
        }}>Delete my Pantry data</button>
      </div>
      {msg && <p className="notice notice--green" style={{ marginTop: '0.75rem' }}>{msg}</p>}
      {err && <p className="notice notice--red" role="alert" style={{ marginTop: '0.75rem' }}>{err}</p>}
    </div>
  );
}

export function ThemePicker() {
  const [theme, setTheme] = useState<Theme>('system');
  useEffect(() => { try { const t = localStorage.getItem('pantry.theme'); if (t === 'light' || t === 'dark') setTheme(t); } catch { /* ignore */ } }, []);
  const pick = (t: Theme) => { setTheme(t); applyTheme(t); };
  return (
    <div className="segmented theme-pick" role="radiogroup" aria-label="Colour theme">
      {(['system', 'light', 'dark'] as Theme[]).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} className={`segmented__btn${theme === t ? ' segmented__btn--on' : ''}`} onClick={() => pick(t)}>
          {t === 'system' ? 'Match device' : t === 'light' ? 'Light' : 'Dark'}
        </button>
      ))}
    </div>
  );
}

export function DeviceData() {
  const [done, setDone] = useState(false);
  return (
    <div className="tools__actions" style={{ marginTop: 0 }}>
      <button className="btn btn--outline btn--sm" onClick={() => { if (confirm('Remove the pantry list and saved recipes stored on this device?')) { clearDeviceData(); setDone(true); } }}>{done ? 'Cleared' : 'Clear this device'}</button>
    </div>
  );
}
