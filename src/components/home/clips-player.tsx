'use client'

import { useEffect } from 'react'

// Plays the writing clips one after another, each once, only while in view, and never in Lite mode
// (D-069). A clip's file is fetched when its turn comes. Renders nothing.
export function ClipsPlayer() {
  useEffect(() => {
    if (document.documentElement.dataset.motion !== 'full') return
    const videos = [...document.querySelectorAll<HTMLVideoElement>('[data-clips] video')]
    const visible = new Set<Element>()
    let current: HTMLVideoElement | undefined

    const turn = () => {
      const waiting = (v?: HTMLVideoElement) => v && visible.has(v) && !v.ended
      const next = waiting(current) ? current : videos.find(waiting)
      if (current !== next) current?.pause()
      current = next
      if (!current) return
      if (!current.src) current.src = current.dataset.src!
      // A phone may refuse to play (battery saver): the picture of the finished writing stays.
      if (current.paused) current.play().catch(() => {})
    }
    const show = (e: Event) => (e.target as HTMLVideoElement).setAttribute('data-on', '')

    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target)
        turn()
      },
      { threshold: 0.6 },
    )
    for (const v of videos) {
      v.addEventListener('playing', show)
      v.addEventListener('ended', turn)
      watch.observe(v)
    }
    return () => {
      watch.disconnect()
      for (const v of videos) {
        v.removeEventListener('playing', show)
        v.removeEventListener('ended', turn)
        v.pause()
      }
    }
  }, [])
  return null
}
