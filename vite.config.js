import { defineConfig } from 'vite';
import { clueBatches } from './src/dictionary/riddles.js';

const indexId = 'virtual:last-letter-solo-clue-index';
const resolvedIndex = '\0' + indexId;

export default defineConfig({
  plugins: [{
    name: 'last-letter-solo-clues',
    resolveId(id) {
      if (id === indexId) return resolvedIndex;
    },
    load(id) {
      if (id !== resolvedIndex) return;
      const entries = clueBatches.map((batch, index) => {
        const number = String(index + 1).padStart(2, '0');
        return `[${JSON.stringify(Object.keys(batch))}, () => import('/src/dictionary/riddles-batch-${number}.js')]`;
      });
      return `export const clueLoaders = new Map([\n${entries.join(',\n')}\n]
        .flatMap(([keys, load]) => keys.map((key) => [key, load])));`;
    },
  }],
});
