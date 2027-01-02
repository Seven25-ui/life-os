'use client'

import { usePathname } from 'next/navigation'
import { Music, Play, Pause, SkipBack, SkipForward, Maximize2, Shuffle, Repeat, Repeat1, Volume2 } from 'lucide-react'
import { useMusic } from './MusicPlayerProvider'
import { useState, useRef, useEffect } from 'react'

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

const formatTime = (sec: number) => {
  if (!sec || isNaN(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function MiniMusicWidget() {
  const pathname = usePathname()
  const [isMinimized, setIsMinimized] = useState(true); const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), [])
  const {
    tracks, currentIndex, isPlaying, isShuffle, isRepeat, progress, duration, volume,
    togglePlay, nextTrack, prevTrack, setIsShuffle, setIsRepeat, setProgress, setVolume, currentTrack
  } = useMusic()

  const progressRef = useRef<HTMLInputElement>(null)
  const volumeRef = useRef<HTMLInputElement>(null)

  if (!mounted || pathname === '/music' || tracks.length === 0 || !currentTrack) return null

  const ytId = currentTrack.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null
  const cover = ytId ? `https://img.youtube.com/vi/${ytId}/default.jpg` : currentTrack.cover_url

  return (
    <div className="fixed bottom-4 right-4 z-50 w-64">
      {isMinimized ? (
        <button onClick={() => setIsMinimized(false)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-3 rounded-full shadow-2xl hover:scale-105 transition ml-auto block">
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
            <button onClick={() => setIsMinimized(true)} className="p-1.5 text-gray-500 hover:text-white transition">
              <Maximize2 size={14} />
            </button>
          </div>

          <div className="px-3 pb-2">
            <input
              ref={progressRef}
              type="range"
              min={0}
              max={duration || 100}
              value={progress}
              onChange={(e) => {
                const val = Number(e.target.value)
                setProgress(val)
                // actual seek handled in provider via setProgress or direct
              }}
              style={{ background: `linear-gradient(to right, #a855f7 ${(progress / (duration || 100)) * 100}%, #2a2a3a ${(progress / (duration || 100)) * 100}%)` }}
              className="w-full cursor-pointer h-1 appearance-none rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-400"
            />
            <div className="flex justify-between text-[10px] text-gray-500 mt-0.5">
              <span>{formatTime(progress)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 pb-3 px-3">
            <button
              onClick={() => setIsShuffle(!isShuffle)}
              className={`p-2 rounded-lg transition ${isShuffle ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500 hover:text-white'}`}
            >
              <Shuffle size={14} />
            </button>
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
            <button
              onClick={() => setIsRepeat(isRepeat ? false : true)}
              className={`p-2 rounded-lg transition ${isRepeat ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500 hover:text-white'}`}
              title={isRepeat ? 'Repeat ON' : 'Repeat OFF'}
            >
              {isRepeat ? <Repeat1 size={14} /> : <Repeat size={14} />}
            </button>
          </div>

          <div className="flex items-center gap-2 px-3 pb-3">
            <Volume2 size={14} className="text-gray-500" />
            <input
              ref={volumeRef}
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{ background: `linear-gradient(to right, #a855f7 ${volume * 100}%, #2a2a3a ${volume * 100}%)` }}
              className="flex-1 h-1 cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-400"
            />
          </div>
        </div>
      )}
    </div>
  )
}