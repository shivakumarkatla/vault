import { useState } from 'react';
import { makeBackup, parseBackup, sampleResources } from '../data/backup';
import { deleteMany, saveMany, saveSettings, useSettings } from '../data/repo';
import type { Resource } from '../domain/types';
import { sendSignInLink, signOut, syncNow } from '../sync/engine';
import { useSyncStatus } from '../sync/status';
import { useUI } from '../ui/UIContext';

function SyncSection() {
  const s = useSyncStatus();
  const { toast } = useUI();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  if (s.state === 'off')
    return (
      <p className="note">
        Your data is saved on this device and works offline. Cloud sync across devices is turned off in this build. See “Turn on sync” in the README to enable it with
        a free Supabase project.
      </p>
    );

  if (s.state === 'signed-out')
    return (
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await sendSignInLink(email.trim());
            setSent(true);
          } catch (err) {
            toast(err instanceof Error ? err.message : 'Could not send the link');
          }
        }}
      >
        <p className="note" style={{ margin: 0 }}>
          Sign in to back up your Vault and keep it in sync on your phone and laptop. We'll email you a one-time sign-in link.
        </p>
        <label>
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn primary" type="submit" disabled={sent}>
          {sent ? 'Link sent. Check your email' : 'Send sign-in link'}
        </button>
      </form>
    );

  return (
    <>
      <p className="note">
        Signed in as <strong>{s.email}</strong>.{' '}
        {s.state === 'error' ? s.error : s.lastSynced ? `Last synced ${new Date(s.lastSynced).toLocaleTimeString()}.` : 'Syncing…'}
      </p>
      <div className="btnrow" style={{ marginTop: 8 }}>
        <button className="btn" onClick={() => void syncNow()} disabled={s.state === 'syncing'}>
          {s.state === 'syncing' ? 'Syncing…' : 'Sync now'}
        </button>
        <button className="btn" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </>
  );
}

export function More({ list }: { list: Resource[] }) {
  const settings = useSettings();
  const { toast, confirm } = useUI();
  const [paste, setPaste] = useState('');
  const backup = makeBackup(list, settings);
  const hasSample = list.some((r) => r.sample);

  async function copy() {
    try {
      await navigator.clipboard.writeText(backup);
      toast('Backup copied');
    } catch {
      toast('Copy failed. Use Download instead');
    }
  }

  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    a.download = `vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importText(text: string) {
    try {
      const { items, settings: s } = parseBackup(text);
      await saveMany(items);
      if (s) await saveSettings(s);
      setPaste('');
      toast(`Imported ${items.length} resources`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That doesn’t look like a Vault backup');
    }
  }

  return (
    <>
      <h1>More</h1>

      <h2>Currency</h2>
      <div className="chips" role="group" aria-label="Currency">
        {['₹', '$', '€', '£'].map((c) => (
          <button key={c} aria-pressed={settings.cur === c} onClick={() => void saveSettings({ ...settings, cur: c })}>
            {c}
          </button>
        ))}
      </div>

      <h2>Sync</h2>
      <SyncSection />

      <h2>Install on your phone</h2>
      <p className="note">
        In Chrome on Android, tap ⋮ then <strong>Install app</strong> (or <strong>Add to Home screen</strong>). On iPhone, use Safari's Share button, then{' '}
        <strong>Add to Home Screen</strong>. Vault then opens like an app and works offline.
      </p>

      <h2>Backup</h2>
      <p className="small mut lead">Download or copy a backup now and then. Import it to restore, or to move data from the single-page Vault.</p>
      <div className="btnrow">
        <button className="btn primary" onClick={download}>
          Download backup
        </button>
        <button className="btn" onClick={() => void copy()}>
          Copy backup
        </button>
        <label className="btn" style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
          Import file
          <input
            type="file"
            accept="application/json,.json,.txt"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await importText(await f.text());
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <textarea style={{ marginTop: 10 }} placeholder="…or paste a backup here" value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Paste backup" />
      <div className="btnrow" style={{ marginTop: 8 }}>
        <button className="btn" disabled={!paste.trim()} onClick={() => void importText(paste)}>
          Import pasted backup
        </button>
      </div>

      <h2>Data</h2>
      <div className="btnrow">
        {hasSample ? (
          <button
            className="btn"
            onClick={async () => {
              await deleteMany(list.filter((r) => r.sample).map((r) => r.id));
              toast('Sample data removed');
            }}
          >
            Remove sample data
          </button>
        ) : (
          <button
            className="btn"
            onClick={async () => {
              await saveMany(sampleResources());
              toast('Sample data added');
            }}
          >
            Add sample data
          </button>
        )}
        <button
          className="btn danger"
          disabled={!list.length}
          onClick={async () => {
            if (!(await confirm('Erase every resource and session? This can’t be undone unless you have a backup.', 'Erase all'))) return;
            await deleteMany(list.map((r) => r.id));
            toast('Everything erased');
          }}
        >
          Erase everything
        </button>
      </div>
      <p className="small mut" style={{ marginTop: 24 }}>
        Vault {__APP_VERSION__}
      </p>
    </>
  );
}
