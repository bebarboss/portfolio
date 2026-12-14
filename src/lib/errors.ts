/** Readable message from an Error, a Supabase/PostgREST error object, or anything else. */
export function errorMessage(err: unknown, fallback = 'เกิดข้อผิดพลาด'): string {
  if (err instanceof Error && err.message) return err.message
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const message = (err as { message: unknown }).message
    if (typeof message === 'string' && message) return message
  }
  return fallback
}
