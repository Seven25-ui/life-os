'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  Music, Plus, Trash2, Disc3, Video, Link2, Play, Pause,
  SkipBack, SkipForward, ListMusic, Shuffle, Repeat, Heart, FolderPlus, X
} from 'lucide-react'

type Track = {
  id: string
  title: string
  artist: string | null
  audio_url: string
  cover_url: string | null
  source: string | null
  is_favorite: boolean
  playlist_id: string | null
}

type Playlist = {
  id: string
  name: string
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

export default function MusicPage() {
  const [tracks, setTracks] = useState<Track[]>([])
const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [selectedPlaylist, setSelectedPlaylist] = useState<string>('all')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [url, setUrl] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [showNewPlaylist, setShowNewPlaylist] = useState(false)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    if (tracks.length > 0) {
      localStorage.setItem('mini_music_tracks', JSON.stringify(tracks))
      localStorage.setItem('mini_music_index', currentIndex.toString())
      localStorage.setItem('mini_music_playing', isPlaying.toString())
    }
  }, [tracks, currentIndex, isPlaying])
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)

  const router = useRouter()
  const supabase = createClient()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const [musicRes, playlistsRes] = await Promise.all([
        supabase.from('music').select('*').order('created_at', { ascending: false }),
        supabase.from('playlists').select('*').order('created_at', { ascending: true }),
      ])
      if (musicRes.data) setTracks(musicRes.data)
      if (playlistsRes.data) setPlaylists(playlistsRes.data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const filteredTracks = tracks.filter((t) => {
    if (selectedPlaylist === 'all') return true
    if (selectedPlaylist === 'favorites') return t.is_favorite
    return t.playlist_id === selectedPlaylist
  })

  const currentTrack = filteredTracks[currentIndex] || null
  const currentYouTubeId = currentTrack?.source === 'youtube' ? getYouTubeId(currentTrack.audio_url) : null

  // YouTube IFrame API
  useEffect(() => {
    if (!currentYouTubeId) return
    const loadYT = () => {
      if ((window as any).YT && (window as any).YT.Player) {
        createYTPlayer()
      } else {
        const tag = document.createElement('script')
        tag.src = 'https://www.youtube.com/iframe_api'
        const firstScriptTag = document.getElementsByTagName('script')[0]
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)
        ;(window as any).onYouTubeIframeAPIReady = createYTPlayer
      }
    }
    const createYTPlayer = () => {
      if (ytPlayerRef.current) ytPlayerRef.current.destroy()
      if (ytContainerRef.current) {
        ytPlayerRef.current = new (window as any).YT.Player(ytContainerRef.current, {
          videoId: currentYouTubeId,
          playerVars: { autoplay: 1, controls: 0, modestbranding: 1, rel: 0 },
          events: {
            onReady: (e: any) => { e.target.playVideo(); setIsPlaying(true) },
            onStateChange: (e: any) => {
              if (e.data === 1) setIsPlaying(true)
              if (e.data === 2) setIsPlaying(false)
              if (e.data === 0) handleTrackEnd()
            },
          },
        })
      }
    }
    loadYT()
    return () => {
      if (ytPlayerRef.current) {
        ytPlayerRef.current.destroy()
        ytPlayerRef.current = null
      }
    }
  }, [currentYouTubeId])

  useEffect(() => {
    if (currentYouTubeId || !audioRef.current || !currentTrack) return
    audioRef.current.src = currentTrack.audio_url
    audioRef.current.load()
    audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
  }, [currentIndex, currentYouTubeId, currentTrack])

  const handleTrackEnd = () => {
    if (isRepeat) {
      if (currentYouTubeId && ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === "function") ytPlayerRef.current.playVideo()
      else if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play() }
      return
    }
    nextTrack()
  }

  const togglePlay = () => {
    if (currentYouTubeId && ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === "function") {
      if (isPlaying) { ytPlayerRef.current.pauseVideo(); setIsPlaying(false) }
      else { ytPlayerRef.current.playVideo(); setIsPlaying(true) }
    } else if (audioRef.current) {
      if (isPlaying) { audioRef.current.pause(); setIsPlaying(false) }
      else { audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {}) }
    }
  }

  const nextTrack = () => {
    if (filteredTracks.length === 0) return
    if (isShuffle) {
      const random = Math.floor(Math.random() * filteredTracks.length)
      setCurrentIndex(random)
    } else {
      setCurrentIndex((i) => (i + 1) % filteredTracks.length)
    }
    setIsPlaying(true)
  }

  const prevTrack = () => {
    if (filteredTracks.length === 0) return
    setCurrentIndex((i) => (i - 1 + filteredTracks.length) % filteredTracks.length)
    setIsPlaying(true)
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !url.trim()) return
    const ytId = getYouTubeId(url)
    const source = ytId ? 'youtube' : 'direct'
    const playlistId = selectedPlaylist !== 'all' && selectedPlaylist !== 'favorites' ? selectedPlaylist : null

    const { data, error } = await supabase
      .from('music')
      .insert([{
        title, artist, audio_url: url,
        cover_url: coverUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null),
        source, user_id: user.id, playlist_id: playlistId,
      }])
      .select().single()

    if (error) { toast.error('Failed to add track'); return }
    if (data) {
      setTracks([data, ...tracks])
      localStorage.setItem('mini_music_tracks', JSON.stringify([data, ...tracks]))
      setTitle(''); setArtist(''); setUrl(''); setCoverUrl('')
      setShowForm(false)
      toast.success(source === 'youtube' ? 'YouTube track added!' : 'Track added!')
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('music').delete().eq('id', id)
    if (!error) {
      setTracks(tracks.filter((t) => t.id !== id))
      toast.success('Track deleted!')
    }
  }

  const toggleFavorite = async (track: Track) => {
    const { error } = await supabase.from('music').update({ is_favorite: !track.is_favorite }).eq('id', track.id)
    if (!error) {
      setTracks(tracks.map((t) => t.id === track.id ? { ...t, is_favorite: !t.is_favorite } : t))
    }
  }

  const createPlaylist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPlaylistName.trim()) return
    const { data, error } = await supabase.from('playlists').insert([{ name: newPlaylistName, user_id: user.id }]).select().single()
    if (error) { toast.error('Failed to create playlist'); return }
    if (data) {
      setPlaylists([...playlists, data])
      setNewPlaylistName('')
      setShowNewPlaylist(false)
      toast.success('Playlist created!')
    }
  }

  const assignToPlaylist = async (trackId: string, playlistId: string) => {
    const value = playlistId === 'none' ? null : playlistId
    const { error } = await supabase.from('music').update({ playlist_id: value }).eq('id', trackId)
    if (!error) {
      setTracks(tracks.map((t) => t.id === trackId ? { ...t, playlist_id: value } : t))
      toast.success('Playlist updated!')
    }
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  const coverToShow = currentYouTubeId
    ? `https://img.youtube.com/vi/${currentYouTubeId}/hqdefault.jpg`
    : currentTrack?.cover_url

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30">
            <Disc3 className="text-purple-400" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">Music Player</h1>
            <p className="text-gray-500 text-sm">Playlists, YouTube & MP3 with shuffle & repeat</p>
          </div>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:opacity-90 transition">
          <Plus size={18} /> Add Track
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#1a1a25] border border-gray-800 rounded-3xl p-6">
            {!currentTrack ? (
              <div className="text-center py-12 text-gray-500">
                <Music size={56} className="mx-auto mb-4 text-gray-700" />
                <p className="text-lg mb-2">No tracks playing</p>
                <p className="text-sm">Click "Add Track" to get started</p>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="w-full md:w-56 h-56 rounded-2xl overflow-hidden border border-gray-800 shrink-0 bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center relative">
                  {coverToShow ? (
                    <img src={coverToShow} alt={currentTrack.title} className="w-full h-full object-cover" />
                  ) : (
                    <Music size={64} className="text-purple-300" />
                  )}
                  {currentYouTubeId && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                      <Video size={12} /> YouTube
                    </div>
                  )}
                </div>
                <div className="flex-1 w-full">
                  <div className="flex items-start justify-between">
                    <div className="mb-4">
                      <h2 className="text-3xl font-bold text-white">{currentTrack.title}</h2>
                      <p className="text-gray-400 text-lg mt-1">{currentTrack.artist || 'Unknown artist'}</p>
                    </div>
                    <button onClick={() => toggleFavorite(currentTrack)} className="p-2 transition">
                      <Heart size={24} className={currentTrack.is_favorite ? 'text-red-500 fill-red-500' : 'text-gray-500 hover:text-red-400'} />
                    </button>
                  </div>

                  {currentYouTubeId && (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-gray-800 mb-4">
                      <div ref={ytContainerRef} className="w-full h-full" />
                    </div>
                  )}
                  {!currentYouTubeId && (
                    <audio ref={audioRef} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={handleTrackEnd} className="w-full mb-4 accent-purple-500" controls />
                  )}

                  <div className="flex items-center gap-4 mt-4">
                    <button onClick={() => setIsShuffle(!isShuffle)} className={`p-2.5 rounded-xl border transition ${isShuffle ? 'bg-purple-500/20 border-purple-500/40 text-purple-300' : 'bg-[#0f0f17] border-gray-800 text-gray-400'}`}>
                      <Shuffle size={18} />
                    </button>
                    <button onClick={prevTrack} className="p-3 rounded-xl bg-[#0f0f17] border border-gray-800 hover:border-purple-500/40 transition">
                      <SkipBack size={20} />
                    </button>
                    <button onClick={togglePlay} className="p-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-600 text-white hover:opacity-90 transition shadow-lg">
                      {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
                    </button>
                    <button onClick={nextTrack} className="p-3 rounded-xl bg-[#0f0f17] border border-gray-800 hover:border-purple-500/40 transition">
                      <SkipForward size={20} />
                    </button>
                    <button onClick={() => setIsRepeat(!isRepeat)} className={`p-2.5 rounded-xl border transition ${isRepeat ? 'bg-purple-500/20 border-purple-500/40 text-purple-300' : 'bg-[#0f0f17] border-gray-800 text-gray-400'}`}>
                      <Repeat size={18} />
                    </button>
                    <div className="ml-auto text-xs text-gray-500">{currentIndex + 1} / {filteredTracks.length}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {showForm && (
            <form onSubmit={handleAdd} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-3xl space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Plus size={18} className="text-purple-400" /> Add New Track</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <input type="text" placeholder="Track title" value={title} onChange={(e) => setTitle(e.target.value)} className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white" required />
                <input type="text" placeholder="Artist (optional)" value={artist} onChange={(e) => setArtist(e.target.value)} className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white" />
              </div>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input type="url" placeholder="YouTube link OR direct .mp3 URL" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full bg-[#0f0f17] border border-gray-700 p-3 pl-10 rounded-xl text-white" required />
              </div>
              <input type="url" placeholder="Cover image URL (optional)" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white" />
              <div className="flex gap-3">
                <button type="submit" className="bg-gradient-to-r from-purple-500 to-pink-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:opacity-90 transition">Add to Playlist</button>
                <button type="button" onClick={() => setShowForm(false)} className="bg-gray-800 hover:bg-gray-700 px-6 py-2.5 rounded-xl transition">Cancel</button>
              </div>
            </form>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-[#1a1a25] border border-gray-800 rounded-3xl p-6 sticky top-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2"><ListMusic size={18} className="text-purple-400" /> Playlists</h2>
              <button onClick={() => setShowNewPlaylist(!showNewPlaylist)} className="p-2 rounded-lg bg-[#0f0f17] border border-gray-800 hover:border-purple-500/40 transition">
                <FolderPlus size={16} className="text-purple-400" />
              </button>
            </div>

            {showNewPlaylist && (
              <form onSubmit={createPlaylist} className="flex gap-2">
                <input type="text" placeholder="New playlist name" value={newPlaylistName} onChange={(e) => setNewPlaylistName(e.target.value)} className="flex-1 bg-[#0f0f17] border border-gray-700 p-2 rounded-lg text-white text-sm" required />
                <button type="submit" className="bg-purple-500 text-white px-3 rounded-lg text-sm font-semibold">Add</button>
              </form>
            )}

            <div className="space-y-1">
              <button onClick={() => { setSelectedPlaylist('all'); setCurrentIndex(0) }} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${selectedPlaylist === 'all' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-gray-400 hover:bg-gray-800'}`}>
                All Tracks ({tracks.length})
              </button>
              <button onClick={() => { setSelectedPlaylist('favorites'); setCurrentIndex(0) }} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition flex items-center gap-2 ${selectedPlaylist === 'favorites' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-gray-400 hover:bg-gray-800'}`}>
                <Heart size={14} /> Favorites ({tracks.filter((t) => t.is_favorite).length})
              </button>
              {playlists.map((pl) => (
                <button key={pl.id} onClick={() => { setSelectedPlaylist(pl.id); setCurrentIndex(0) }} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${selectedPlaylist === pl.id ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-gray-400 hover:bg-gray-800'}`}>
                  {pl.name} ({tracks.filter((t) => t.playlist_id === pl.id).length})
                </button>
              ))}
            </div>

            <div className="border-t border-gray-800 pt-4 space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {filteredTracks.length === 0 && <p className="text-gray-500 text-center py-6 text-sm">No tracks in this playlist</p>}
              {filteredTracks.map((track, index) => {
                const ytId = track.source === 'youtube' ? getYouTubeId(track.audio_url) : null
                const isActive = index === currentIndex
                return (
                  <div key={track.id} onClick={() => setCurrentIndex(index)} className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition group ${isActive ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/40' : 'bg-[#0f0f17] border border-gray-800 hover:border-purple-500/30'}`}>
                    <span className="text-xs text-gray-500 w-4">{index + 1}</span>
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center overflow-hidden relative shrink-0">
                      {ytId ? (
                        <img src={`https://img.youtube.com/vi/${ytId}/default.jpg`} alt={track.title} className="w-full h-full object-cover" />
                      ) : track.cover_url ? (
                        <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
                      ) : (
                        <Music size={14} className="text-purple-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium text-sm truncate">{track.title}</p>
                      <p className="text-xs text-gray-500 truncate">{track.artist || 'Unknown artist'}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleFavorite(track) }} className="p-1 transition">
                      <Heart size={14} className={track.is_favorite ? 'text-red-500 fill-red-500' : 'text-gray-500 hover:text-red-400'} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(track.id) }} className="text-red-400 hover:text-red-300 transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
