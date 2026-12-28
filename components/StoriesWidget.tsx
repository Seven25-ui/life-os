'use client'

import { useState, useEffect } from 'react'
import { BookOpen, Clock, Search, Sparkles, X, ChevronDown } from 'lucide-react'
import { STORIES, type Story } from '@/lib/stories'

const CATEGORIES = ['All', 'History', 'Tech', 'Science', 'Life', 'Business']
const ITEMS_PER_PAGE = 6

export default function StoriesWidget() {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [activeStory, setActiveStory] = useState<Story | null>(null)
const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE)

  const filteredStories = STORIES
    .filter((s) => selectedCategory === 'All' || s.category === selectedCategory)
    .filter((s) => s.title.toLowerCase().includes(search.toLowerCase()) || s.content.toLowerCase().includes(search.toLowerCase()))

  const visibleStories = filteredStories.slice(0, visibleCount)
  const hasMore = visibleCount < filteredStories.length

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat)
    setVisibleCount(ITEMS_PER_PAGE)
  }

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="text-blue-400" size={22} />
          <h2 className="text-xl font-semibold">Daily Reads</h2>
          <span className="text-xs text-gray-500">({filteredStories.length} stories)</span>
        </div>
        <Sparkles className="text-purple-400" size={18} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
          <input
            type="text"
            placeholder="Search stories..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setVisibleCount(ITEMS_PER_PAGE) }}
            className="w-full bg-[#1a1a25] border border-gray-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/40"
          />
        </div>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryChange(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : 'bg-[#1a1a25] border border-gray-800 text-gray-400 hover:border-blue-500/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visibleStories.length === 0 && (
          <p className="text-gray-500 text-center py-8 col-span-2">No stories found.</p>
        )}
        {visibleStories.map((story) => (
          <button
            key={story.id}
            onClick={() => setActiveStory(story)}
            className="text-left bg-[#1a1a25] border border-gray-800 rounded-2xl overflow-hidden hover:border-blue-500/40 hover:-translate-y-0.5 transition group"
          >
            <div className="relative h-32 overflow-hidden">
              {story.image ? (
                <img src={story.image} alt={story.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-500/30 to-purple-500/30" />
              )}
              <img src={story.image} alt={story.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a25] to-transparent" />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                  {story.category}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock size={12} /> {story.readTime}
                </span>
              </div>
              <h3 className="font-semibold text-white text-lg">{story.title}</h3>
              <p className="text-sm text-gray-400 mt-1 line-clamp-2">{story.content}</p>
            </div>
          </button>
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => setVisibleCount((c) => c + ITEMS_PER_PAGE)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 text-blue-300 font-semibold hover:from-blue-500/30 hover:to-purple-500/30 transition"
          >
            <ChevronDown size={18} /> Load More ({filteredStories.length - visibleCount} remaining)
          </button>
        </div>
      )}

      {activeStory && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xl z-[9999] flex items-center justify-center p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="bg-[#14141f] border border-gray-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-[10000] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 overflow-hidden rounded-t-3xl">
              <img src={activeStory.image} alt={activeStory.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14141f] via-transparent to-transparent" />
              <button
                onClick={() => setActiveStory(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-black/50 backdrop-blur text-gray-200 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-8 -mt-8 relative">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">
                  {activeStory.category}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock size={12} /> {activeStory.readTime}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white mb-4">{activeStory.title}</h1>
              <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{activeStory.content}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
