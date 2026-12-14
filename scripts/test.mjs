// Runs Vitest from a cwd with an upper-case drive letter. On Windows, a lower-case drive
// (e:\ vs E:\, common in VS Code terminals) makes Vitest load two copies of itself and every
// suite fails with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process'

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase())
const bin = `${cwd}/node_modules/vitest/vitest.mjs`
const { status } = spawnSync(process.execPath, [bin, 'run', ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
})
process.exit(status ?? 1)
