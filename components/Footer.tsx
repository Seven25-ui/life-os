'use client'

import Link from 'next/link'
import { Sparkles, VenetianMask } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function Footer() {
  const [year, setYear] = useState<number | null>(null)

  useEffect(() => {
    setYear(new Date().getFullYear())
  }, [])

  return (
    <footer className="border-t border-gray-800 bg-[#14141f] mt-12">
      <div className="max-w-6xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="text-purple-400" size={20} />
              <h3 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Life OS
              </h3>
            </div>
            <p className="text-sm text-gray-400">
              Your all-in-one personal dashboard for notes, tasks, goals, habits, and daily reads.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/dashboard" className="hover:text-blue-400 transition">Dashboard</Link></li>
              <li><Link href="/notes" className="hover:text-blue-400 transition">Notes</Link></li>
              <li><Link href="/tasks" className="hover:text-blue-400 transition">Tasks</Link></li>
              <li><Link href="/calendar" className="hover:text-blue-400 transition">Calendar</Link></li>
              <li><Link href="/games" className="hover:text-blue-400 transition">Games</Link></li>
              <li><Link href="/music" className="hover:text-blue-400 transition">Music</Link></li>
              <li><Link href="/gallery" className="hover:text-blue-400 transition">Gallery</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Company</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/about" className="hover:text-blue-400 transition">About</Link></li>
              <li><Link href="/terms" className="hover:text-blue-400 transition">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-blue-400 transition">Privacy Policy</Link></li>
              <li><Link href="/contact" className="hover:text-blue-400 transition">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Connect</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="https://github.com/Seven25-ui/life-os" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition">GitHub</a></li>
              <li><a href="https://life-os-dun-omega.vercel.app" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition">Live Demo</a></li>
              <li><a href="mailto:guardianagene6@gmail.com" className="hover:text-blue-400 transition">Email</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gray-500">
            &copy; {year ?? 2026} Life OS. All rights reserved.
          </p>
          <p className="text-xs text-gray-400 flex items-center gap-1.5">
            Created by <VenetianMask size={14} className="text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.8)] animate-pulse" />
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent font-semibold drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">
              Aloy &amp; Se7en Team
            </span>
          </p>
        </div>
      </div>
    </footer>
  )
}
