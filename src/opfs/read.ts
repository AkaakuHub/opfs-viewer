export type Request = {
  action: 'list' | 'preview';
  path: string[];
};

export type Scope = {
  origin: string;
  documentStarted: number;
};

export type Entry = { kind: 'directory' | 'file'; name: string };

export type Listing = {
  kind: 'directory';
  entries: Entry[];
  truncated: boolean;
};

export type Preview = {
  kind: 'file';
  size: number;
  modified: number;
  format: 'UTF-8' | 'Hex';
  content: string;
  truncated: boolean;
};

export type Result = {
  scope: Scope;
  data: Listing | Preview;
};

// This function is serialized into the inspected page and the Safari console.
export async function readOpfs(request: Request, expected?: Scope | null): Promise<Result> {
  const scope = { origin: self.origin, documentStarted: performance.timeOrigin };
  if (self !== top || !isSecureContext || scope.origin === 'null' ||
      !/^https?:\/\//.test(scope.origin) || typeof navigator.storage?.getDirectory !== 'function') {
    throw new Error('OPFS requires a supported top-level HTTPS or trustworthy local page.');
  }
  if (expected && (scope.origin !== expected.origin ||
      scope.documentStarted !== expected.documentStarted)) {
    throw new Error('The inspected document changed. Reload the root.');
  }
  if (request.path.some((segment) => !segment || segment === '.' || segment === '..' ||
      segment.includes('/') || segment.includes('\\'))) {
    throw new Error('Invalid path segment.');
  }

  const parents = request.action === 'list' ? request.path : request.path.slice(0, -1);
  let directory = await navigator.storage.getDirectory();
  for (const name of parents) {
    directory = await directory.getDirectoryHandle(name);
  }
  if (request.action === 'list') {
    const entries: Entry[] = [];
    for await (const { name, kind } of directory.values()) {
      if (entries.length === 2_000) {
        return { scope, data: { kind: 'directory', entries, truncated: true } };
      }
      entries.push({ name, kind });
    }
    return { scope, data: { kind: 'directory', entries, truncated: false } };
  }

  const name = request.path.at(-1);
  if (!name) throw new Error('A file name is required.');
  const file = await (await directory.getFileHandle(name)).getFile();
  const bytes = new Uint8Array(await file.slice(0, 32_768).arrayBuffer());
  const metadata = { kind: 'file' as const, size: file.size, modified: file.lastModified };
  try {
    const truncated = file.size > bytes.length;
    const content = new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: truncated });
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(content)) throw new Error('Binary file');
    return { scope, data: { ...metadata, format: 'UTF-8', content, truncated } };
  } catch {
    const hex = Array.from(bytes.subarray(0, 1_024), (byte) =>
      byte.toString(16).padStart(2, '0'));
    const lines: string[] = [];
    for (let start = 0; start < hex.length; start += 16) {
      lines.push(hex.slice(start, start + 16).join(' '));
    }
    return { scope, data: {
      ...metadata,
      format: 'Hex',
      content: lines.join('\n'),
      truncated: file.size > 1_024,
    } };
  }
}
