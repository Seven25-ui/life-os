'use client'

import { useEffect, useState, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { Music, Play, Pause, SkipBack, SkipForward, X, Maximize2 } from 'lucide-react'

type Track = {
  id: string
  title: string
  artist: string | null
  audio_url: string
  cover_url: string | null
  source: string | null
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

export default function MiniMusicWidget() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const pathname = usePathname()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)

  // Load state from localStorage
  useEffect(() => {
    const loadState = () => {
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
            setIsVisible(true)
          }
        }
      } catch (e) {
        console.error('Failed to load music state', e)
      }
    }
    loadState()

    // Listen for updates from Music page
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'mini_music_tracks' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue)
          setTracks(parsed)
          setIsVisible(parsed.length > 0)
        } catch {}
      }
      if (e.key === 'mini_music_index' && e.newValue) {
        setCurrentIndex(parseInt(e.newValue))
      }
      if (e.key === 'mini_music_playing' && e.newValue) {
        setIsPlaying(e.newValue === 'true')
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const currentTrack = tracks[currentIndex] || null
  const currentYouTubeId = currentTrack?.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null

  // Don't show widget on /music page (already has full player)
  if (pathname === '/music') return null

  const togglePlay = () => {
    const newState = !isPlaying
    setIsPlaying(newState)
    localStorage.setItem('mini_music_playing', newState.toString())

    if (currentYouTubeId && ytPlayerRef.current) {
      if (newState) ytPlayerRef.current.playVideo()
      else ytPlayerRef.current.pauseVideo()
    } else if (audioRef.current) {
      if (newState) audioRef.current.play().catch(() => {})
      else audioRef.current.pause()
    }
  }

  const nextTrack = () => {
    if (tracks.length === 0) return
    const newIndex = (currentIndex + 1) % tracks.length
    setCurrentIndex(newIndex)
    localStorage.setItem('mini_music_index', newIndex.toString())
    setIsPlaying(true)
    localStorage.setItem('mini_music_playing', 'true')
  }

  const prevTrack = () => {
    if (tracks.length === 0) return
    const newIndex = (currentIndex - 1 + tracks.length) % tracks.length
    setCurrentIndex(newIndex)
    localStorage.setItem('mini_music_index', newIndex.toString())
    setIsPlaying(true)
    localStorage.setItem('mini_music_playing', 'true')
  }

  const closeWidget = () => {
    setIsVisible(false)
    setIsPlaying(false)
    localStorage.setItem('mini_music_playing', 'false')
  }

  if (!isVisible || !currentTrack) return null

  const coverToShow = currentYouTubeId
    ? `https://img.youtube.com/vi/${currentYouTubeId}/default.jpg`
    : currentTrack.cover_url

  return (
    <>
      {/* Hidden audio/YouTube player */}
      {currentYouTubeId && (
        <div className="hidden">
          <div ref={ytContainerRef} />
        </div>
      )}
      {!currentYouTubeId && (
        <audio ref={audioRef} src={currentTrack.audio_url} className="hidden" />
      )}

      {/* Floating Widget */}
      <div className="fixed bottom-4 right-4 z-50 max-w-sm">
        {isMinimized ? (
          <button
            onClick={() => setIsMinimized(false)}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-3 rounded-full shadow-2xl hover:scale-105 transition"
          >
            <Music size={20} />
          </button>
        ) : (
          <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 p-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center overflow-hidden shrink-0">
                {coverToShow ? (
                  <img src={coverToShow} alt={currentTrack.title} className="w-full h-full object-cover" />
                ) : (
                  <Music size={18} className="text-purple-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold text-sm truncate">{currentTrack.title}</p>
                <p className="text-xs text-gray-500 truncate">{currentTrack.artist || 'Unknown artist'}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-1.5 text-gray-500 hover:text-white transition"
                  title="Minimize"
                >
                  <Maximize2 size={14} />
                </button>
                <button
                  onClick={closeWidget}
                  className="p-1.5 text-gray-500 hover:text-red-400 transition"
                  title="Close"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 pb-3 px-3">
              <button onClick={prevTrack} className="p-2 text-gray-400 hover:text-white transition">
                <SkipBack size={16} />
              </button>
              <button
                onClick={togglePlay}
                className="p-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-600 text-white hover:opacity-90 transition"
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
              </button>
              <button onClick={nextTrack} className="p-2 text-gray-400 hover:text-white transition">
                <SkipForward size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
