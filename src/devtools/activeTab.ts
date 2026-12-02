import { browser } from 'wxt/browser';
import { readOpfs, type Request, type Scope } from '../opfs/read.ts';
import { parseResult } from './result.ts';

export function activeTabReader() {
  const active = browser.tabs.query({ active: true, currentWindow: true })
    .then(([tab]) => tab?.id);
  return {
    async inspect(request: Request, scope: Scope | undefined, signal: AbortSignal) {
      const tabId = await active;
      signal.throwIfAborted();
      if (tabId === undefined) throw new Error('Open a website in Safari first.');
      const [reply] = await browser.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: 'MAIN',
        func: readOpfs,
        args: [request, scope ?? null],
      });
      signal.throwIfAborted();
      if (!reply) throw new Error('Allow access to this website in Safari to read its OPFS.');
      return parseResult(reply.result, request, scope);
    },
    onNavigated(clear: () => void) {
      browser.tabs.onUpdated.addListener((id, change) => {
        if (change.status !== 'loading') return;
        void active.then((tabId) => {
          if (id === tabId) clear();
        });
      });
      browser.tabs.onActivated.addListener(({ tabId }) => {
        void active.then((id) => {
          if (tabId !== id) window.close();
        });
      });
    },
  };
}
