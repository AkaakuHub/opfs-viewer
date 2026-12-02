import { readOpfs } from '../src/opfs/read.ts';

const args = process.argv.slice(2);
const shortcut = args[0] === '--shortcut';
const [action, ...path] = shortcut ? args.slice(1) : args;
if (action !== 'list' && (action !== 'preview' || path.length === 0)) {
  console.error('Usage: vp run console [--shortcut] list [directory ...] | preview [directory ...] file');
  process.exit(1);
}
const request = JSON.stringify({ action, path });
const call = `(${readOpfs.toString()})(${request})`;
console.log(shortcut
  ? `${call}.then(
  ({ scope, data }) => completion(scope.origin + '\\n\\n' + (
    data.kind === 'directory'
      ? data.entries.map(entry => entry.name + (entry.kind === 'directory' ? '/' : '')).sort().join('\\n') +
        (data.truncated ? '\\n…' : data.entries.length ? '' : '空のフォルダーです')
      : data.content + (data.truncated ? '\\n…' : '')
  )),
  error => completion(String(error))
);`
  : `${call}.then(result => console.log(result), error => console.error(error))`);
