'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Wallet, Plus, TrendingDown } from 'lucide-react'

type Expense = {
  id: string
  title: string
  amount: number
  category: string
  date: string
  notes: string | null
}

const categories = ['Food', 'Transport', 'Bills', 'Shopping', 'Entertainment', 'Health', 'Other']

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState<Date | null>(null)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    setNow(new Date())
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const { data } = await supabase
        .from('expenses')
        .select('*')
        .order('date', { ascending: false })
      if (data) setExpenses(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !amount) return

    const { data, error } = await supabase
      .from('expenses')
      .insert([{
        title,
        amount: parseFloat(amount),
        category,
        date: date || new Date().toISOString().split('T')[0],
        notes,
        user_id: user.id,
      }])
      .select()
      .single()

    if (error) { toast.error('Failed to add expense'); return }
    if (data) {
      setExpenses([data, ...expenses])
      setTitle(''); setAmount(''); setNotes(''); setDate('')
      toast.success('Expense added! ??')
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (!error) {
      setExpenses(expenses.filter((e) => e.id !== id))
      toast.success('Expense deleted!')
    }
  }

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0)

  const currentMonth = now ? now.getMonth() : 0
  const currentYear = now ? now.getFullYear() : 0
  const monthlyTotal = expenses
    .filter((e) => {
      const d = new Date(e.date)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const byCategory = expenses.reduce((acc: Record<string, number>, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount)
    return acc
  }, {})

  if (loading || !now) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Wallet className="text-emerald-400" size={32} />
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
            Expenses
          </h1>
          <p className="text-gray-500 text-sm">Track your spending & budget</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <p className="text-sm text-gray-400 mb-1">Total Spent</p>
          <p className="text-3xl font-bold text-white">?{total.toLocaleString()}</p>
        </div>
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <p className="text-sm text-gray-400 mb-1">This Month</p>
          <p className="text-3xl font-bold text-emerald-400">?{monthlyTotal.toLocaleString()}</p>
        </div>
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <p className="text-sm text-gray-400 mb-1">Transactions</p>
          <p className="text-3xl font-bold text-white">{expenses.length}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleCreate} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <h2 className="text-lg font-semibold text-gray-200">? Add Expense</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <input
            type="text"
            placeholder="What did you buy?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Amount (?)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          />
        </div>
        <input
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:opacity-90 transition"
        >
          Add Expense
        </button>
      </form>

      {/* By Category */}
      {Object.keys(byCategory).length > 0 && (
        <div className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingDown size={18} className="text-emerald-400" /> Spending by Category
          </h2>
          <div className="space-y-3">
            {Object.entries(byCategory)
              .sort(([, a], [, b]) => b - a)
              .map(([cat, amt]) => {
                const pct = total > 0 ? (amt / total) * 100 : 0
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-300">{cat}</span>
                      <span className="text-gray-400">?{amt.toLocaleString()} ({pct.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* Expenses List */}
      <div className="space-y-3">
        {expenses.length === 0 && <p className="text-gray-500 text-center py-8">Wala pa kay expenses. ??</p>}
        {expenses.map((e) => (
          <div key={e.id} className="bg-[#1a1a25] border border-gray-800 p-4 rounded-2xl flex justify-between items-center hover:border-emerald-500/40 transition">
            <div>
              <p className="text-white font-medium">{e.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {e.category} • {e.date} {e.notes && `• ${e.notes}`}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-emerald-400 font-semibold">-?{Number(e.amount).toLocaleString()}</span>
              <button onClick={() => handleDelete(e.id)} className="text-red-400 text-sm hover:underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
