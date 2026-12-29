'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Image as ImageIcon, Upload, Trash2, X, Sparkles } from 'lucide-react'

type Photo = {
  id: string
  caption: string | null
  image_url: string
  created_at: string
}

const compressImage = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target?.result as string
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const MAX_SIZE = 1920
        let width = img.width
        let height = img.height
        if (width > height) {
          if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE }
        } else {
          if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE }
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx?.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() })
              resolve(compressedFile)
            } else {
              reject(new Error('Compression failed'))
            }
          },
          'image/jpeg',
          0.8
        )
      }
      img.onerror = reject
    }
    reader.onerror = reject
  })
}

export default function GalleryPage() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [activePhoto, setActivePhoto] = useState<Photo | null>(null)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchPhotos = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const { data } = await supabase
        .from('gallery')
        .select('*')
        .order('created_at', { ascending: false })

      if (data) setPhotos(data)
      setLoading(false)
    }
    fetchPhotos()
  }, [router, supabase])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    if (!rawFile) return

    setUploading(true)
    let file = rawFile
    try {
      file = await compressImage(rawFile)
      toast.info('Photo compressed!')
    } catch {
      toast.error('Compression failed, using original')
    }

    const filePath = `${user.id}-${Date.now()}.jpg`

    const { error: uploadError } = await supabase.storage
      .from('life-os-gallery')
      .upload(filePath, file, { upsert: true })

    if (uploadError) {
      toast.error('Upload failed: ' + uploadError.message)
      setUploading(false)
      return
    }

    const { data: urlData } = supabase.storage.from('life-os-gallery').getPublicUrl(filePath)

    const { data, error } = await supabase
      .from('gallery')
      .insert([{ caption: caption || null, image_url: urlData.publicUrl, user_id: user.id }])
      .select()
      .single()

    if (error) {
      toast.error('Failed to save photo')
      setUploading(false)
      return
    }

    if (data) {
      setPhotos([data, ...photos])
      setCaption('')
      toast.success('Photo uploaded!')
    }
    setUploading(false)
  }

  const handleDelete = async (photo: Photo) => {
    const urlParts = photo.image_url.split('/life-os-gallery/')
    const filePath = urlParts.length > 1 ? urlParts[urlParts.length - 1] : null

    const { error } = await supabase.from('gallery').delete().eq('id', photo.id)
    if (error) {
      toast.error('Failed to delete photo')
      return
    }

    if (filePath) {
      await supabase.storage.from('life-os-gallery').remove([filePath])
    }

    setPhotos(photos.filter((p) => p.id !== photo.id))
    setActivePhoto(null)
    toast.success('Photo deleted!')
  }

  if (loading) return <div className="p-8 text-white">Loading gallery...</div>

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 backdrop-blur">
            <ImageIcon className="text-purple-400" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-2">
              Life OS Gallery <Sparkles className="text-pink-400" size={22} />
            </h1>
            <p className="text-gray-400 text-sm">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'} in your collection
            </p>
          </div>
        </div>

        {/* Compact Upload Row */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Caption (optional)..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="bg-[#0f0f17] border border-gray-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 w-44"
          />
          <label className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white px-5 py-2.5 rounded-xl font-semibold cursor-pointer transition-all shadow-lg shadow-purple-500/20 whitespace-nowrap">
            <Upload size={18} />
            {uploading ? 'Uploading...' : 'Upload'}
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Gallery Grid */}
      {photos.length === 0 ? (
        <div className="text-center py-20">
          <div className="inline-block p-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 mb-6">
            <ImageIcon size={64} className="text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Wala pa kay photos</h3>
          <p className="text-gray-500 text-sm">Type a caption, then click Upload to add your first memory!</p>
        </div>
      ) : (
        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 [column-fill:_balance]">
          {photos.map((photo) => (
            <div
              key={photo.id}
              onClick={() => setActivePhoto(photo)}
              className="group relative mb-4 break-inside-avoid rounded-2xl overflow-hidden border border-gray-800 hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(168,85,247,0.25)] cursor-pointer"
            >
              <img
                src={photo.image_url}
                alt={photo.caption || 'Gallery photo'}
                className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                {photo.caption && (
                  <p className="text-white font-semibold text-sm line-clamp-2">{photo.caption}</p>
                )}
                <p className="text-gray-300 text-xs mt-1">
                  {new Date(photo.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full View Modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-xl z-[9999] flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <div className="max-w-5xl w-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setActivePhoto(null)}
              className="absolute top-4 right-4 p-2.5 rounded-xl bg-black/50 backdrop-blur border border-white/10 text-white hover:bg-red-500/20 hover:border-red-500/40 transition z-10"
            >
              <X size={20} />
            </button>
            <div className="rounded-3xl overflow-hidden bg-[#0a0a12]">
              <img
                src={activePhoto.image_url}
                alt={activePhoto.caption || 'Gallery photo'}
                className="w-full max-h-[80vh] object-contain"
              />
            </div>
            <div className="mt-4 flex items-center justify-between p-4 rounded-2xl bg-[#1a1a25]/80 backdrop-blur-xl border border-white/5">
              <div>
                {activePhoto.caption && (
                  <p className="text-white font-semibold">{activePhoto.caption}</p>
                )}
                <p className="text-gray-400 text-sm">
                  {new Date(activePhoto.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => handleDelete(activePhoto)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
