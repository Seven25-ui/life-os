'use client'

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'

type Track = {
  id: string
  title: string
  artist: string | null
  audio_url: string
  cover_url: string | null
  source: string | null
}

type MusicContextType = {
  tracks: Track[]
  currentIndex: number
  isPlaying: boolean
  setTracks: (t: Track[]) => void
  setCurrentIndex: (i: number) => void
  togglePlay: () => void
  nextTrack: () => void
  prevTrack: () => void
  currentTrack: Track | null
}

const MusicContext = createContext<MusicContextType | null>(null)

export function useMusic() {
  const ctx = useContext(MusicContext)
  if (!ctx) throw new Error('useMusic must be used within MusicPlayerProvider')
  return ctx
}

function getYouTubeId(url: string): string | null {
  try {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    ]
    for (const p of patterns) {
      const m = url.match(p)
      if (m) return m[1]
    }
    return null
  } catch {
    return null
  }
}

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const [tracks, setTracks] = useState<Track[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)

  const currentTrack = tracks[currentIndex] || null
  const currentYouTubeId = currentTrack?.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedTracks = localStorage.getItem('mini_music_tracks')
      const savedIndex = localStorage.getItem('mini_music_index')
      const savedPlaying = localStorage.getItem('mini_music_playing')
      if (savedTracks) {
        const parsed = JSON.parse(savedTracks)
        if (parsed.length > 0) {
          setTracks(parsed)
          setCurrentIndex(savedIndex ? parseInt(savedIndex) : 0)
          setIsPlaying(savedPlaying === 'true')
        }
      }
    } catch {}
  }, [])

  // Save to localStorage
  useEffect(() => {
    if (tracks.length > 0) {
      localStorage.setItem('mini_music_tracks', JSON.stringify(tracks))
      localStorage.setItem('mini_music_index', currentIndex.toString())
      localStorage.setItem('mini_music_playing', isPlaying.toString())
    }
  }, [tracks, currentIndex, isPlaying])

  // Play direct audio
  useEffect(() => {
    if (!currentTrack || currentYouTubeId) return
    if (audioRef.current) {
      audioRef.current.src = currentTrack.audio_url
      audioRef.current.load()
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false))
      }
    }
  }, [currentTrack?.id, currentYouTubeId, isPlaying])

  // Play YouTube
  useEffect(() => {
    if (!currentYouTubeId) return
    const init = () => {
      if (ytPlayerRef.current) ytPlayerRef.current.destroy()
      if (ytContainerRef.current) {
        ytPlayerRef.current = new (window as any).YT.Player(ytContainerRef.current, {
          videoId: currentYouTubeId,
          playerVars: { autoplay: isPlaying ? 1 : 0, controls: 0 },
          events: {
            onReady: (e: any) => { if (isPlaying) e.target.playVideo() },
            onStateChange: (e: any) => {
              if (e.data === 0) nextTrack()
            },
          },
        })
      }
    }
    if ((window as any).YT && (window as any).YT.Player) {
      init()
    } else {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      const first = document.getElementsByTagName('script')[0]
      first.parentNode?.insertBefore(tag, first)
      ;(window as any).onYouTubeIframeAPIReady = init
    }
  }, [currentYouTubeId, isPlaying])

  const togglePlay = () => {
    const next = !isPlaying
    setIsPlaying(next)
    if (currentYouTubeId && ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === 'function') {
      if (next) ytPlayerRef.current.playVideo()
      else ytPlayerRef.current.pauseVideo()
    } else if (audioRef.current) {
      if (next) audioRef.current.play().catch(() => {})
      else audioRef.current.pause()
    }
  }

  const nextTrack = () => {
    if (tracks.length === 0) return
    setCurrentIndex((i) => (i + 1) % tracks.length)
    setIsPlaying(true)
  }

  const prevTrack = () => {
    if (tracks.length === 0) return
    setCurrentIndex((i) => (i - 1 + tracks.length) % tracks.length)
    setIsPlaying(true)
  }

  return (
    <MusicContext.Provider value={{ tracks, currentIndex, isPlaying, setTracks, setCurrentIndex, togglePlay, nextTrack, prevTrack, currentTrack }}>
      {children}
      {/* Persistent Audio & YouTube Player */}
      <audio ref={audioRef} className="hidden" />
      <div className="hidden">
        <div ref={ytContainerRef} />
      </div>
    </MusicContext.Provider>
  )
}
