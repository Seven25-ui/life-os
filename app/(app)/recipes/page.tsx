'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ChefHat } from 'lucide-react'

type Recipe = {
  id: string
  title: string
  ingredients: string | null
  instructions: string | null
  tags: string[] | null
}

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [title, setTitle] = useState('')
  const [ingredients, setIngredients] = useState('')
  const [instructions, setInstructions] = useState('')
  const [tags, setTags] = useState('')
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const { data } = await supabase
        .from('recipes')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setRecipes(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean)

    const { data, error } = await supabase
      .from('recipes')
      .insert([{ title, ingredients, instructions, tags: tagsArray, user_id: user.id }])
      .select()
      .single()

    if (error) { toast.error('Failed to add recipe'); return }
    if (data) {
      setRecipes([data, ...recipes])
      setTitle(''); setIngredients(''); setInstructions(''); setTags('')
      toast.success('Recipe saved! 🍳')
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('recipes').delete().eq('id', id)
    if (!error) {
      setRecipes(recipes.filter((r) => r.id !== id))
      toast.success('Recipe deleted!')
    }
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <ChefHat className="text-orange-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-yellow-500 bg-clip-text text-transparent">
          Recipes
        </h1>
      </div>

      <form onSubmit={handleCreate} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <input
          type="text"
          placeholder="Recipe title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          required
        />
        <textarea
          placeholder="Ingredients..."
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          rows={3}
        />
        <textarea
          placeholder="Instructions / Steps..."
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          rows={4}
        />
        <input
          type="text"
          placeholder="Tags (e.g., dinner, quick, healthy)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-orange-500 to-yellow-500 text-black px-6 py-2.5 rounded-xl font-semibold hover:opacity-90 transition"
        >
          Add Recipe
        </button>
      </form>

      <div className="space-y-4">
        {recipes.length === 0 && <p className="text-gray-500 text-center py-8">Wala pa kay recipes. 🍳</p>}
        {recipes.map((r) => (
          <div key={r.id} className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-orange-500/40 transition">
            <div className="flex justify-between items-start">
              <h2 className="text-lg font-semibold text-white">{r.title}</h2>
              <button onClick={() => handleDelete(r.id)} className="text-red-400 text-sm hover:underline">
                Delete
              </button>
            </div>
            {r.ingredients && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Ingredients</p>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{r.ingredients}</p>
              </div>
            )}
            {r.instructions && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Instructions</p>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{r.instructions}</p>
              </div>
            )}
            {r.tags && r.tags.length > 0 && (
              <div className="mt-3 flex gap-2 flex-wrap">
                {r.tags.map((tag, i) => (
                  <span key={i} className="text-xs bg-orange-500/10 text-orange-300 border border-orange-500/20 px-2.5 py-1 rounded-full">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
