'use client'

import { Mail, ExternalLink } from 'lucide-react'

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Mail className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Contact
        </h1>
      </div>

      <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-8 space-y-6 text-gray-300 leading-relaxed">
        <p className="text-gray-400">
          Have a question, suggestion, or feedback? Reach out through any of these channels:
        </p>

        <div className="space-y-3">
          <a
            href="mailto:guardianagene6@gmail.com"
            className="flex items-center gap-4 bg-[#0f0f17] border border-gray-800 rounded-xl p-5 hover:border-blue-500/40 transition group"
          >
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 shrink-0">
              <Mail className="text-blue-400" size={22} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="text-white font-medium group-hover:text-blue-400 transition text-sm break-all">
                guardianagene6@gmail.com
              </p>
            </div>
            <ExternalLink size={18} className="ml-auto text-gray-500 group-hover:text-blue-400 transition" />
          </a>

          <a
            href="https://github.com/Seven25-ui/life-os"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 bg-[#0f0f17] border border-gray-800 rounded-xl p-5 hover:border-purple-500/40 transition group"
          >
            <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <ExternalLink className="text-purple-400" size={22} />
            </div>
            <div>
              <p className="text-xs text-gray-500">GitHub Repository</p>
              <p className="text-white font-medium group-hover:text-purple-400 transition">
                Seven25-ui/life-os
              </p>
            </div>
            <ExternalLink size={18} className="ml-auto text-gray-500 group-hover:text-purple-400 transition" />
          </a>
        </div>

        <div className="border-t border-gray-800 pt-6">
          <p className="text-sm text-gray-500">
            We usually respond within 24-48 hours. For urgent matters, please mention it in the subject line.
          </p>
        </div>
      </div>
    </div>
  )
}
