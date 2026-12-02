import { browser } from 'wxt/browser';
import { readOpfs, type Request, type Scope } from '../opfs/read.ts';
import { parseResult } from './result.ts';

const timeoutMs = 8_000;

async function evaluate(expression: string): Promise<unknown> {
  if (import.meta.env.FIREFOX || import.meta.env.SAFARI) {
    const reply: unknown = await browser.devtools.inspectedWindow.eval(expression);
    if (!Array.isArray(reply)) throw new Error('Invalid response from Developer Tools.');
    const [value, error]: unknown[] = reply;
    if (error && typeof error === 'object') {
      if ('value' in error && typeof error.value === 'string') throw new Error(error.value);
      if ('code' in error && typeof error.code === 'string') throw new Error(error.code);
      throw new Error('Could not inspect this page.');
    }
    return value;
  }
  return new Promise((resolve, reject) => {
    chrome.devtools.inspectedWindow.eval(expression, (value: unknown, error) => {
      if (error) reject(new Error(error.value ?? error.code ?? 'Could not inspect this page.'));
      else resolve(value);
    });
  });
}

function startExpression(key: string, request: Request, expected: Scope | undefined) {
  const slot = `globalThis[${JSON.stringify(key)}]`;
  return `(() => {
    const job = { state: 'pending' };
    Object.defineProperty(globalThis, ${JSON.stringify(key)}, { configurable: true, value: job });
    setTimeout(() => { delete ${slot}; }, ${timeoutMs + 1_000});
    (${readOpfs.toString()})(${JSON.stringify(request)}, ${JSON.stringify(expected)})
      .then(value => {
        job.value = value;
        job.state = 'ready';
      }, error => {
        job.message = String(error?.message ?? error);
        job.state = 'failed';
      });
    return 'started';
  })()`;
}

async function runRequest(request: Request, expected: Scope | undefined, signal: AbortSignal) {
  signal.throwIfAborted();
  const key = `__opfs_viewer_${crypto.randomUUID()}`;
  const slot = `globalThis[${JSON.stringify(key)}]`;
  if (await evaluate(startExpression(key, request, expected)) !== 'started') {
    throw new Error('Could not start the OPFS request.');
  }

  while (true) {
    signal.throwIfAborted();
    const reply = await evaluate(`(() => {
      const job = ${slot};
      if (!job || job.state === 'pending') return job ?? null;
      delete ${slot};
      return job;
    })()`);
    signal.throwIfAborted();
    if (reply === null) throw new Error('The inspected document changed. Reload the root.');
    if (typeof reply !== 'object' || !('state' in reply)) {
      throw new Error('Invalid response from the inspected page.');
    }
    if (reply.state === 'ready' && 'value' in reply) return parseResult(reply.value, request, expected);
    if (reply.state === 'failed' && 'message' in reply && typeof reply.message === 'string') {
      throw new Error(reply.message);
    }
    if (reply.state !== 'pending') throw new Error('Invalid response from the inspected page.');
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
}

export function inspect(request: Request, expected: Scope | undefined, navigation: AbortSignal) {
  const operation = new AbortController();
  return new Promise<Awaited<ReturnType<typeof runRequest>>>((resolve, reject) => {
    navigation.throwIfAborted();
    const cleanup = () => {
      clearTimeout(deadline);
      navigation.removeEventListener('abort', abort);
    };
    const stop = (reason: unknown) => {
      cleanup();
      operation.abort(reason);
      reject(reason);
    };
    const abort = () => stop(navigation.reason);
    const deadline = setTimeout(() => stop(new DOMException('OPFS timed out.', 'TimeoutError')), timeoutMs);
    navigation.addEventListener('abort', abort, { once: true });
    void runRequest(request, expected, operation.signal).then(resolve, reject).finally(cleanup);
  });
}
