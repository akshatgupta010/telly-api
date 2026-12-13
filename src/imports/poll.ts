import { setTimeout } from 'node:timers/promises';
import { processNextImport } from './processor.ts';

export async function pollImports(signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      await processNextImport();
    } catch (error) {
      console.error('Import worker polling failed', error);
    }
    await setTimeout(1000, undefined, { signal }).catch((error: Error) => {
      if (error.name !== 'AbortError') throw error;
    });
  }
}
