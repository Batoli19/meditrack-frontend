import { createContext, useContext, useState, type ReactNode } from 'react';
import { Cookie } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import './cookies.css';

type Choice = 'essential' | 'preferences';
const choiceName = 'meditrack_choice';
const layoutName = 'meditrack_sidebar';

function read(name: string) {
  try {
    return document.cookie.split('; ').find(entry => entry.startsWith(name + '='))?.split('=')[1];
  } catch {
    return undefined;
  }
}

function write(name: string, value: string) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  try {
    document.cookie = name + '=' + value + '; Path=/; SameSite=Lax; Max-Age=' +
      (value ? 180 * 86400 : 0) + secure;
    return read(name) === (value || undefined);
  } catch {
    return false;
  }
}

type Preferences = {
  openSettings: () => void;
  expanded: boolean;
  toggleSidebar: () => void;
};
const Context = createContext<Preferences | null>(null);
export function usePreferences() {
  const preferences = useContext(Context);
  if (!preferences) throw new Error('CookiePreferences is missing.');
  return preferences;
}

export function CookieSettingsButton({ className }: { className?: string }) {
  const { openSettings } = usePreferences();
  return <button type="button" className={className} onClick={openSettings}>Cookie preferences</button>;
}

export function CookiePreferences({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Choice | null>(() => {
    const saved = read(choiceName);
    return saved === 'preferences' || saved === 'essential' ? saved : null;
  });
  const [expanded, setExpanded] = useState(() =>
    choice !== 'preferences' || read(layoutName) !== 'collapsed');
  const [settings, setSettings] = useState(false);
  const [allowLayout, setAllowLayout] = useState(false);
  const [blocked, setBlocked] = useState(false);

  function openSettings() {
    setAllowLayout(choice === 'preferences');
    setSettings(true);
  }
  function save(next: Choice) {
    const layout = next === 'preferences' ? (expanded ? 'expanded' : 'collapsed') : '';
    const layoutSaved = write(layoutName, layout);
    const saved = write(choiceName, next);
    setChoice(next);
    setBlocked(!saved || !layoutSaved);
    setSettings(false);
  }
  function toggleSidebar() {
    if (choice === 'preferences' && !write(layoutName, expanded ? 'collapsed' : 'expanded'))
      setBlocked(true);
    setExpanded(!expanded);
  }

  return (
    <Context.Provider value={{ openSettings, expanded, toggleSidebar }}>
      {children}
      {!choice && (
        <aside className="cookie-notice" aria-label="Cookies">
          <div className="cookie-panel">
            <Cookie size={21} aria-hidden="true" />
            <div>
              <strong>Cookies</strong>
              <p>Optional cookies remember your sidebar layout.</p>
            </div>
            <div className="cookie-actions">
              <button type="button" onClick={openSettings}>Manage</button>
              <button type="button" onClick={() => save('essential')}>Essential only</button>
              <button type="button" onClick={() => save('preferences')}>Allow preferences</button>
            </div>
          </div>
        </aside>
      )}
      {blocked && <button type="button" className="cookie-error" onClick={() => setBlocked(false)}>
        Cookies blocked. Preferences apply to this tab only. ×
      </button>}
      <ModalDialog open={settings} title="Cookie preferences" className="cookie-settings"
        onClose={() => setSettings(false)}
        footer={<button type="button" className="cookie-save" onClick={() => save(allowLayout ? 'preferences' : 'essential')}>Save preferences</button>}>
        <div className="cookie-option">
          <strong>Essential</strong><span>Always on</span>
          <p>Saves your cookie choice for 180 days and, if requested, your sign-in for 7 days.</p>
        </div>
        <label className="cookie-option">
          <strong>Sidebar layout</strong>
          <input type="checkbox" checked={allowLayout} onChange={e => setAllowLayout(e.target.checked)} />
          <span>Remembers the expanded or collapsed sidebar for 180 days.</span>
        </label>
      </ModalDialog>
    </Context.Provider>
  );
}
