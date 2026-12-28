const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const Icon = ({ d, fill }: { d: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d={d} {...p} fill={fill ? 'currentColor' : 'none'} />
  </svg>
)

export const SoundOn = () => <Icon d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9q2 3 0 6M18.500 6.500q4 5.500 0 11" />
export const SoundOff = () => <Icon d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5" />
export const Fast = () => <Icon d="M4 6l7 6l-7 6ZM12.500 6l7 6l-7 6Z" fill />
export const Close = () => <Icon d="M6 6l12 12M18 6L6 18" />
export const Help = () => <Icon d="M8 9a4 4 0 1 1 6 3.500q-2 1.200 -2 3M12 19.500v.1" />
export const Again = () => <Icon d="M19.500 12a7.500 7.500 0 1 1 -2.300 -5.400M18 2.500v4.500h-4.500" />
export const Down = () => <Icon d="M6 9.500l6 6l6 -6" />
