'use client'

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'

type Track = {
  id: string
  title: string
  artist: string | null
  audio_url: string
  cover_url: string | null
  source: string | null
  is_favorite?: boolean
}

type MusicContextType = {
  tracks: Track[]
  currentIndex: number
  isPlaying: boolean
  isShuffle: boolean
  isRepeat: boolean
  progress: number
  duration: number
  volume: number
  setTracks: (t: Track[]) => void
  setCurrentIndex: (i: number) => void
  togglePlay: () => void
  nextTrack: () => void
  prevTrack: () => void
  setIsShuffle: (v: boolean) => void
  setIsRepeat: (v: boolean) => void
  setProgress: (v: number) => void
  setVolume: (v: number) => void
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
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)
  const ytIntervalRef = useRef<any>(null)
  const autoNextIntervalRef = useRef<any>(null)

  const currentTrack = tracks[currentIndex] || null
  const currentYouTubeId = currentTrack?.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null

  // pinakabag-ong values para sa YouTube callbacks
  const playingRef = useRef(isPlaying)
  const endedRef = useRef<(player: any) => void>(() => {})
  playingRef.current = isPlaying
  const volumeRef = useRef(volume)
  volumeRef.current = volume

  // kung sobra na ang index (pananglitan human og delete), balik sa una
  useEffect(() => {
    if (tracks.length > 0 && !tracks[currentIndex]) setCurrentIndex(0)
  }, [tracks, currentIndex])

  useEffect(() => {
    if (!started || !isPlaying) return
    // Fallback: magpadayon bisan sa background tab
    autoNextIntervalRef.current = setInterval(() => {
      if (isPlaying && currentTrack && currentYouTubeId && ytPlayerRef.current) {
        if (typeof ytPlayerRef.current.getCurrentTime === 'function') {
          const current = ytPlayerRef.current.getCurrentTime()
          if (typeof ytPlayerRef.current.getDuration === 'function') {
            const dur = ytPlayerRef.current.getDuration()
            if (dur > 0 && current >= dur - 0.5) {
              if (isRepeat) ytPlayerRef.current.playVideo()
              else nextTrack()
            }
          }
        }
      }
    }, 1000)
    return () => {
      if (autoNextIntervalRef.current) clearInterval(autoNextIntervalRef.current)
    }
  }, [isPlaying, currentYouTubeId, currentTrack, isRepeat])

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

  useEffect(() => {
    if (tracks.length > 0) {
      localStorage.setItem('mini_music_tracks', JSON.stringify(tracks))
      localStorage.setItem('mini_music_index', currentIndex.toString())
      localStorage.setItem('mini_music_playing', isPlaying.toString())
    }
  }, [tracks, currentIndex, isPlaying])

  // Audio playback & seek
  useEffect(() => {
    if (!currentTrack || currentYouTubeId) { audioRef.current?.pause(); return }
    if (audioRef.current) {
      audioRef.current.src = currentTrack.audio_url
      audioRef.current.load()
      audioRef.current.volume = volume
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false))
      }
    }
  }, [currentTrack?.id, currentYouTubeId])

  // YouTube setup
  useEffect(() => {
    if (!currentYouTubeId) return
    const init = () => {
      if (ytPlayerRef.current) ytPlayerRef.current.destroy()
      if (ytContainerRef.current) {
        const el = document.createElement('div')
        ytContainerRef.current.replaceChildren(el)
        ytPlayerRef.current = new (window as any).YT.Player(el, {
          videoId: currentYouTubeId,
          playerVars: { autoplay: playingRef.current ? 1 : 0, controls: 0 },
          events: {
            onReady: (e: any) => {
              e.target.setVolume(volumeRef.current * 100)
              if (playingRef.current) e.target.playVideo()
              if (typeof e.target.getDuration === 'function') setDuration(e.target.getDuration())
            },
            onStateChange: (e: any) => {
              if (e.data === 1) {
                if (ytIntervalRef.current) clearInterval(ytIntervalRef.current)
                ytIntervalRef.current = setInterval(() => {
                  if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
                    setProgress(ytPlayerRef.current.getCurrentTime())
                    if (typeof ytPlayerRef.current.getDuration === 'function') {
                      const d = ytPlayerRef.current.getDuration()
                      if (d !== duration) setDuration(d)
                    }
                  }
                }, 1000)
              }
              if (e.data === 2 || e.data === 0) {
                if (ytIntervalRef.current) {
                  clearInterval(ytIntervalRef.current)
                  ytIntervalRef.current = null
                }
              }
              if (e.data === 0) {
                endedRef.current(e.target)
              }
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

    return () => {
      if (ytIntervalRef.current) clearInterval(ytIntervalRef.current)
      if (ytPlayerRef.current) {
        ytPlayerRef.current.destroy()
        ytPlayerRef.current = null
      }
    }
  }, [currentYouTubeId])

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
    if (isShuffle && tracks.length > 1) {
      // ayaw pilia ang parehas nga kanta
      const step = 1 + Math.floor(Math.random() * (tracks.length - 1))
      setCurrentIndex((i) => (i + step) % tracks.length)
    } else {
      setCurrentIndex((i) => (i + 1) % tracks.length)
    }
    setIsPlaying(true)
  }

  endedRef.current = (player: any) => {
    if (isRepeat || tracks.length === 1) player.playVideo()
    else nextTrack()
  }

  const prevTrack = () => {
    if (tracks.length === 0) return
    setCurrentIndex((i) => (i - 1 + tracks.length) % tracks.length)
    setIsPlaying(true)
  }

  // Actual seek handling
  const handleSetProgress = (val: number) => {
    setProgress(val)
    if (currentYouTubeId && ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === 'function') {
      ytPlayerRef.current.seekTo(val, true)
    } else if (audioRef.current) {
      audioRef.current.currentTime = val
    }
  }

  // Actual volume handling
  const handleSetVolume = (val: number) => {
    setVolume(val)
    if (audioRef.current) audioRef.current.volume = val
    if (currentYouTubeId && ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
      ytPlayerRef.current.setVolume(val * 100)
    }
  }

  return (
    <MusicContext.Provider value={{
      tracks, currentIndex, isPlaying, isShuffle, isRepeat, progress, duration, volume,
      setTracks, setCurrentIndex, togglePlay, nextTrack, prevTrack,
      setIsShuffle, setIsRepeat, setProgress: handleSetProgress, setVolume: handleSetVolume, currentTrack
    }}>
      {children}
      <audio
        ref={audioRef}
        className="hidden"
        onTimeUpdate={() => {
          if (audioRef.current) {
            setProgress(audioRef.current.currentTime)
            setDuration(audioRef.current.duration || 0)
          }
        }}
        onEnded={() => {
          if (isRepeat || tracks.length === 1) {
            if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play() }
          } else nextTrack()
        }}
      />
      <div className="hidden">
        <div ref={ytContainerRef} />
      </div>
    </MusicContext.Provider>
  )
}