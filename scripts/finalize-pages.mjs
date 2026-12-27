import { rename } from 'node:fs/promises';

const output = new URL('../dist-pages/', import.meta.url);
await rename(new URL('demo.html', output), new URL('index.html', output));
