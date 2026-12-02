import type { Entry, Request, Result, Scope } from '../opfs/read.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isEntry(value: unknown): value is Entry {
  return isRecord(value) && typeof value.name === 'string' &&
    (value.kind === 'directory' || value.kind === 'file');
}

export function parseResult(value: unknown, request: Request, expected: Scope | undefined): Result {
  if (isRecord(value) && isRecord(value.scope) && isRecord(value.data)) {
    const { origin, documentStarted } = value.scope;
    const { kind, truncated, entries, size, modified, format, content } = value.data;
    if (typeof origin === 'string' && /^https?:\/\//.test(origin) &&
        typeof documentStarted === 'number' && Number.isFinite(documentStarted) &&
        typeof truncated === 'boolean') {
      if (expected && (origin !== expected.origin || documentStarted !== expected.documentStarted)) {
        throw new Error('The inspected document changed. Reload the root.');
      }
      const scope = { origin, documentStarted };
      if (request.action === 'list' && kind === 'directory' &&
          Array.isArray(entries) && entries.length <= 2_000 && entries.every(isEntry)) {
        return { scope, data: { kind, truncated, entries } };
      }
      if (request.action === 'preview' && kind === 'file' && typeof size === 'number' &&
          Number.isSafeInteger(size) && size >= 0 && typeof modified === 'number' &&
          Number.isFinite(modified) && (format === 'UTF-8' || format === 'Hex') &&
          typeof content === 'string' && content.length <= 32_768) {
        return { scope, data: { kind, truncated, size, modified, format, content } };
      }
    }
  }
  throw new Error('Invalid response from the inspected page.');
}
