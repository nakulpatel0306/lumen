import { create } from 'zustand'
import type { OrganId } from '../body/organs'
import { protocolById, type Keyframe } from '../sim/protocols'
import { runtime } from '../sim/runtime'
import type { BrainRegionId } from '../body/brain'
import type { Frames } from '../body/frames'
import type { ConditionId, Illness } from '../sim/conditions'
import type { Sex } from '../sim/types'
import type { Readout } from '../sim/types'

export type Mode = 'explore' | 'clinical' | 'protocols' | 'quiz'
export type View = 'tissue' | 'flow'
export type Tab = 'details' | 'tutor'
export type Layer = 'skin' | 'skeleton' | 'organs' | 'vessels'
/** A side to swing to, or a 45° step clockwise or counter-clockwise seen from above. */
export type Facing = 'front' | 'left' | 'back' | 'right' | 'cw' | 'ccw'

interface UiState {
  mode: Mode
  view: View
  selected: OrganId | null
  hovered: OrganId | null
  protocolId: string | null
  /** The condition whose notes are open in the side panel. */
  condition: ConditionId | null
  illness: Illness
  /** Which reference body is on screen. */
  sex: Sex
  brainRegion: BrainRegionId | null
  hoveredBrain: BrainRegionId | null
  /** Where every structure sits in the body that is loaded, read off the model. */
  frames: Frames | null
  tab: Tab
  /** The named vessel under the pointer and where it was hit, in world space. */
  vessel: { name: string; point: [number, number, number] } | null
  layers: Record<Layer, boolean>
  /** Turntable: the camera orbits slowly until someone takes the controls. */
  spin: boolean
  /** A one-off request to turn the camera; the id makes repeats count. */
  facing: { side: Facing; id: number } | null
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
  selectCondition: (id: ConditionId | null) => void
  selectBrain: (id: BrainRegionId | null) => void
  hoverBrain: (id: BrainRegionId | null) => void
  setSex: (sex: Sex) => void
  setFrames: (frames: Frames) => void
  hover: (id: OrganId | null) => void
  startProtocol: (id: string | null) => void
  setTab: (tab: Tab) => void
  hoverVessel: (vessel: UiState['vessel']) => void
  toggleLayer: (layer: Layer) => void
  setSpin: (spin: boolean) => void
  face: (side: Facing) => void
  ask: (text: string) => void
  sync: () => void
}

export const useUi = create<UiState>((set) => ({
  mode: 'explore',
  view: 'tissue',
  selected: null,
  hovered: null,
  protocolId: null,
  condition: null,
  illness: {},
  sex: runtime.profile.sex,
  brainRegion: null,
  hoveredBrain: null,
  frames: null,
  tab: 'details',
  vessel: null,
  layers: { skin: true, skeleton: true, organs: true, vessels: true },
  spin: true,
  facing: null,
  pendingQuestion: null,

  readout: runtime.current,
  keyframe: null,
  playing: runtime.playing,
  finished: false,
  speed: runtime.speed,
  simTime: 0,

  setMode: (mode) => set({ mode }),
  setView: (view) => set({ view }),
  select: (selected) => set({ selected, condition: null, brainRegion: null }),
  selectCondition: (condition) => set({ condition, selected: null, brainRegion: null, tab: 'details' }),
  selectBrain: (brainRegion) => set({ brainRegion, selected: null, condition: null, tab: 'details' }),
  hoverBrain: (hoveredBrain) => set({ hoveredBrain }),
  setSex: (sex) => {
    runtime.setProfile({ ...runtime.profile, sex })
    set({ sex, selected: null, brainRegion: null, frames: null })
    useUi.getState().sync()
  },
  setFrames: (frames) => set({ frames }),
  hover: (hovered) => set({ hovered }),
  startProtocol: (protocolId) => {
    const protocol = protocolId ? protocolById(protocolId) : undefined
    if (protocol) runtime.start(protocol)
    else runtime.reset()
    set({ protocolId: protocol ? protocol.id : null })
    useUi.getState().sync()
  },
  setTab: (tab) => set({ tab }),
  hoverVessel: (vessel) => set({ vessel }),
  toggleLayer: (layer) => set((s) => ({ layers: { ...s.layers, [layer]: !s.layers[layer] }, vessel: null, hovered: null })),
  setSpin: (spin) => set({ spin }),
  face: (side) => set({ facing: { side, id: Date.now() }, spin: false }),
  ask: (text) => set({ tab: 'tutor', pendingQuestion: { id: Date.now(), text } }),
  sync: () =>
    set({
      readout: runtime.current,
      keyframe: runtime.keyframe,
      playing: runtime.playing,
      finished: runtime.playback?.finished ?? false,
      speed: runtime.speed,
      simTime: runtime.state.t,
      illness: runtime.inputs.illness,
    }),
}))
