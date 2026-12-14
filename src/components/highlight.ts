// Loaded on demand by PostContent and the editor, so highlight.js stays out of the main bundle.
import { common, createLowlight } from 'lowlight'

export const lowlight = createLowlight(common)

export const codeLanguages = [
  'plaintext',
  'bash',
  'python',
  'javascript',
  'typescript',
  'json',
  'sql',
  'yaml',
  'xml',
  'css',
  'go',
  'java',
  'c',
  'cpp',
  'csharp',
  'php',
  'rust',
  'markdown',
  'diff',
] as const

export function highlight(code: string, language?: string | null) {
  if (language && language !== 'plaintext' && lowlight.registered(language)) {
    return lowlight.highlight(language, code)
  }
  return lowlight.highlightAuto(code)
}
