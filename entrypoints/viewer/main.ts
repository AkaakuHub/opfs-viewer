import { browser } from 'wxt/browser';
import { activeTabReader } from '../../src/devtools/activeTab.ts';
import { inspect as inspectDevtools } from '../../src/devtools/bridge.ts';
import type { Listing, Preview, Request, Scope } from '../../src/opfs/read.ts';
import markup from '../../src/ui/viewer.html?raw';
import './style.css';

const reader = document.documentElement.dataset.surface === 'popup'
  ? activeTabReader()
  : {
    inspect: inspectDevtools,
    onNavigated: (clear: () => void) => browser.devtools.network.onNavigated.addListener(clear),
  };
document.body.insertAdjacentHTML('afterbegin', markup);

function element<T extends keyof HTMLElementTagNameMap>(tag: T, id: string) {
  const node = document.querySelector<HTMLElementTagNameMap[T]>(`${tag}#${id}`);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node;
}

const root = element('button', 'root');
const up = element('button', 'up');
const reload = element('button', 'reload');
const origin = element('p', 'origin');
const path = element('p', 'path');
const status = element('p', 'status');
const entries = element('ul', 'entries');
const preview = element('section', 'preview');
const metadata = element('p', 'metadata');
const content = element('pre', 'content');

let navigation = new AbortController();
let scope: Scope | undefined;
let current: Request = { action: 'list', path: [] };

function renderListing(listing: Listing) {
  status.textContent = listing.truncated
    ? 'Only the first 2,000 entries are shown.'
    : listing.entries.length === 0 ? 'Directory is empty.' : '';
  const sorted = listing.entries.sort((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'directory' ? -1 : 1);
  for (const entry of sorted) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = entry.kind === 'directory' ? `${entry.name}/` : entry.name;
    button.addEventListener('click', () => {
      void load({
        action: entry.kind === 'directory' ? 'list' : 'preview',
        path: [...current.path, entry.name],
      }, true);
    });
    row.append(button);
    entries.append(row);
  }
}

function renderPreview(file: Preview) {
  preview.hidden = false;
  metadata.textContent = `${file.size.toLocaleString()} B · ${new Date(file.modified).toLocaleString()} · ${file.format}`;
  content.textContent = file.content;
  status.textContent = file.truncated ? 'Preview truncated.' : '';
}

function setLoading(loading: boolean) {
  for (const button of [root, up, reload]) button.disabled = loading;
  if (!loading) up.disabled = current.path.length === 0;
}

function clearView() {
  entries.replaceChildren();
  preview.hidden = true;
  content.textContent = '';
  metadata.textContent = '';
}

async function load(request: Request, moveFocus = false) {
  const { signal } = navigation;
  clearView();
  setLoading(true);
  status.textContent = 'Reading OPFS…';
  path.textContent = `/${request.path.join('/')}`;
  current = request;
  try {
    const result = await reader.inspect(request, scope, signal);
    if (signal.aborted) return;
    scope = result.scope;
    origin.textContent = scope.origin;
    if (result.data.kind === 'directory') renderListing(result.data);
    else renderPreview(result.data);
  } catch (error) {
    if (signal.aborted) return;
    status.textContent = error instanceof DOMException && error.name === 'TimeoutError'
      ? 'The inspected page did not respond in time.'
      : error instanceof Error ? error.message : 'Could not read OPFS.';
  } finally {
    if (!signal.aborted) {
      setLoading(false);
      if (moveFocus) (entries.querySelector('button') ?? (preview.hidden ? reload : content)).focus();
    }
  }
}

function loadRoot() {
  scope = undefined;
  origin.textContent = '';
  void load({ action: 'list', path: [] });
}

root.addEventListener('click', loadRoot);
up.addEventListener('click', () => void load({ action: 'list', path: current.path.slice(0, -1) }, true));
reload.addEventListener('click', () => void load(current));
reader.onNavigated(() => {
  navigation.abort();
  navigation = new AbortController();
  scope = undefined;
  current = { action: 'list', path: [] };
  origin.textContent = '';
  path.textContent = '/';
  clearView();
  status.textContent = 'Page changed. Reload to inspect its OPFS.';
  setLoading(false);
});
loadRoot();
