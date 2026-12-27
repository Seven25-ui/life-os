'use client'

import { Info, Sparkles } from 'lucide-react'
import Link from 'next/link'

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Info className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          About Life OS
        </h1>
      </div>
      <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-8 space-y-6 text-gray-300 leading-relaxed">
        <p><strong className="text-white">Life OS</strong> is your all-in-one personal dashboard designed to help you organize your life, track your goals, and stay productive every day.</p>
        <p>It combines notes, tasks, bookmarks, calendar, goals, journal, habits, recipes, expenses, and daily reads into one beautiful, modern interface.</p>
        <p>Built with Next.js, Supabase, and Tailwind CSS, Life OS is fast, secure, and works on any device.</p>
        <div className="border-t border-gray-800 pt-6">
          <h2 className="text-xl font-semibold text-white mb-3 flex items-center gap-2">
            <Sparkles className="text-purple-400" size={20} /> Features
          </h2>
          <ul className="space-y-2 text-sm list-disc list-inside text-gray-400">
            <li>Notes with tags, filter, and sort</li>
            <li>Tasks with priorities, due dates, and filters</li>
            <li>Bookmarks for links you love</li>
            <li>Calendar view for tasks</li>
            <li>Goals with progress tracking</li>
            <li>Journal with mood tracking</li>
            <li>Habit tracker with streaks</li>
            <li>Recipes manager</li>
            <li>Expense tracker with categories</li>
            <li>Daily Reads with 25+ stories</li>
            <li>Quiz game with sound effects</li>
          </ul>
        </div>
        <Link href="/dashboard" className="inline-block bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:opacity-90 transition">
          Go to Dashboard
        </Link>
      </div>
    </div>
  )
}
