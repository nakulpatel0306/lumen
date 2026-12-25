import { create } from 'zustand'
import type { OrganId } from '../body/organs'
import { protocolById, type Keyframe } from '../sim/protocols'
import { runtime } from '../sim/runtime'
import type { Readout } from '../sim/types'

export type Mode = 'explore' | 'protocols' | 'quiz'
export type View = 'tissue' | 'flow'
export type Tab = 'details' | 'tutor'

interface UiState {
  mode: Mode
  view: View
  selected: OrganId | null
  hovered: OrganId | null
  protocolId: string | null
  tab: Tab
  /** A question queued for the tutor from elsewhere in the UI. */
  pendingQuestion: { id: number; text: string } | null

  // Snapshot of the runtime, refreshed a few times a second for React panels.
  readout: Readout
  keyframe: Keyframe | null
  playing: boolean
  finished: boolean
  speed: number
  simTime: number

  setMode: (mode: Mode) => void
  setView: (view: View) => void
  select: (id: OrganId | null) => void
  hover: (id: OrganId | null) => void
  startProtocol: (id: string | null) => void
  setTab: (tab: Tab) => void
  ask: (text: string) => void
  sync: () => void
}

export const useUi = create<UiState>((set) => ({
  mode: 'explore',
  view: 'tissue',
  selected: null,
  hovered: null,
  protocolId: null,
  tab: 'details',
  pendingQuestion: null,

  readout: runtime.current,
  keyframe: null,
  playing: runtime.playing,
  finished: false,
  speed: runtime.speed,
  simTime: 0,

  setMode: (mode) => set({ mode }),
  setView: (view) => set({ view }),
  select: (selected) => set({ selected }),
  hover: (hovered) => set({ hovered }),
  startProtocol: (protocolId) => {
    const protocol = protocolId ? protocolById(protocolId) : undefined
    if (protocol) runtime.start(protocol)
    else runtime.reset()
    set({ protocolId: protocol ? protocol.id : null })
    useUi.getState().sync()
  },
  setTab: (tab) => set({ tab }),
  ask: (text) => set({ tab: 'tutor', pendingQuestion: { id: Date.now(), text } }),
  sync: () =>
    set({
      readout: runtime.current,
      keyframe: runtime.keyframe,
      playing: runtime.playing,
      finished: runtime.playback?.finished ?? false,
      speed: runtime.speed,
      simTime: runtime.state.t,
    }),
}))
