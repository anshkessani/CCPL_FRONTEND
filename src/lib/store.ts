import { useSyncExternalStore } from 'react'

/* Tiny in-memory store. Demo data lives in plain objects: call commit() after changing
   them and every component using useStore() re-renders. A page refresh resets the data. */
let version = 0
const listeners = new Set<() => void>()

export const commit = () => { version++; listeners.forEach(l => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useStore = () => useSyncExternalStore(subscribe, () => version)
