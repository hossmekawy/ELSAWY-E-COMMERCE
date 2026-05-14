export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function flipDirection(dir: 'left' | 'right', isRtl: boolean): 'left' | 'right' {
  if (!isRtl) return dir
  return dir === 'left' ? 'right' : 'left'
}

export function getTextAlign(isRtl: boolean): 'text-right' | 'text-left' {
  return isRtl ? 'text-right' : 'text-left'
}
