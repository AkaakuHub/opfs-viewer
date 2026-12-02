import { readOpfs } from '../src/opfs/read.ts';

const [action, ...path] = process.argv.slice(2);
if (action !== 'list' && (action !== 'preview' || path.length === 0)) {
  console.error('Usage: npm run --silent console -- list [directory ...] | preview [directory ...] file');
  process.exit(1);
}
const request = JSON.stringify({ action, path });
console.log(`(${readOpfs.toString()})(${request}).then(result => console.log(result), error => console.error(error))`);
