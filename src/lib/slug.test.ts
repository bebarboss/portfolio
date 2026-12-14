import { describe, expect, it } from 'vitest'
import { isValidSlug, slugify } from './slug'

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Notebook RAG: Ask Your PDFs!')).toBe('notebook-rag-ask-your-pdfs')
  })

  it('strips Latin accents', () => {
    expect(slugify('Café Déjà Vu')).toBe('cafe-deja-vu')
  })

  it('collapses separators and trims hyphens', () => {
    expect(slugify('  --Airflow   ETL__v2--  ')).toBe('airflow-etl-v2')
  })

  it('keeps Thai text', () => {
    expect(slugify('บอท สลิป')).toBe('บอท-สลิป')
  })

  it('returns empty for symbols only', () => {
    expect(slugify('!!!')).toBe('')
  })

  it('caps length without a trailing hyphen', () => {
    const slug = slugify(`${'a'.repeat(79)} b`)
    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug.endsWith('-')).toBe(false)
  })
})

describe('isValidSlug', () => {
  it('accepts slugify output and rejects bad input', () => {
    expect(isValidSlug(slugify('Slip Bot 2'))).toBe(true)
    expect(isValidSlug('')).toBe(false)
    expect(isValidSlug('a--b')).toBe(false)
    expect(isValidSlug('-a')).toBe(false)
    expect(isValidSlug('a b')).toBe(false)
  })
})
