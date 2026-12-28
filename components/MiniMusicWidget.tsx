'use client'

import { usePathname } from 'next/navigation'
import { Music, Play, Pause, SkipBack, SkipForward, X, Maximize2 } from 'lucide-react'
import { useMusic } from './MusicPlayerProvider'
import { useState } from 'react'

function getYouTubeId(url: string): string | null {
  try {
    const patterns = [/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/]
    for (const p of patterns) {
      const m = url.match(p)
      if (m) return m[1]
    }
    return null
  } catch { return null }
}

export default function MiniMusicWidget() {
  const pathname = usePathname()
  const [isMinimized, setIsMinimized] = useState(false)
  const { tracks, currentIndex, isPlaying, togglePlay, nextTrack, prevTrack, currentTrack } = useMusic()

  if (pathname === '/music' || tracks.length === 0 || !currentTrack) return null

  const ytId = currentTrack.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null
  const cover = ytId ? `https://img.youtube.com/vi/${ytId}/default.jpg` : currentTrack.cover_url

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      {isMinimized ? (
        <button onClick={() => setIsMinimized(false)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-3 rounded-full shadow-2xl hover:scale-105 transition">
          <Music size={20} />
        </button>
      ) : (
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 p-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center overflow-hidden shrink-0">
              {cover ? <img src={cover} alt={currentTrack.title} className="w-full h-full object-cover" /> : <Music size={18} className="text-purple-300" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">{currentTrack.title}</p>
              <p className="text-xs text-gray-500 truncate">{currentTrack.artist || 'Unknown artist'}</p>
            </div>
            <button onClick={() => setIsMinimized(true)} className="p-1.5 text-gray-500 hover:text-white transition"><Maximize2 size={14} /></button>
          </div>
          <div className="flex items-center justify-center gap-3 pb-3 px-3">
            <button onClick={prevTrack} className="p-2 text-gray-400 hover:text-white transition"><SkipBack size={16} /></button>
            <button onClick={togglePlay} className="p-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-600 text-white hover:opacity-90 transition">
              {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
            </button>
            <button onClick={nextTrack} className="p-2 text-gray-400 hover:text-white transition"><SkipForward size={16} /></button>
          </div>
        </div>
      )}
    </div>
  )
}
