// Node module hook: makes `import x from './a.png'` resolve to the file's absolute path,
// so scripts can import src/data/content.ts (which imports images through Vite).
import { fileURLToPath } from 'node:url'

const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif)$/i

export async function load(url, context, nextLoad) {
  if (IMAGE.test(new URL(url).pathname)) {
    const path = fileURLToPath(url)
    return {
      format: 'module',
      shortCircuit: true,
      source: `export default ${JSON.stringify(path)};`,
    }
  }
  return nextLoad(url, context)
}
