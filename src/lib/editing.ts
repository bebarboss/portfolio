import { createContext, useContext } from 'react'

/**
 * True while a component renders inside the Puck editor. Scroll-driven motion
 * (parallax, reveal-on-scroll) and autoplay switch off so blocks stay still
 * and easy to drag.
 */
export const EditingContext = createContext(false)

export function useIsEditing() {
  return useContext(EditingContext)
}
