'use client'

import { FileText } from 'lucide-react'

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <FileText className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Terms of Service
        </h1>
      </div>
      <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-8 space-y-6 text-gray-300 leading-relaxed text-sm">
        <p className="text-gray-500">Last updated: December 27, 2026</p>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">1. Acceptance of Terms</h2>
          <p>By accessing or using Life OS, you agree to be bound by these Terms of Service. If you do not agree, please do not use the service.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">2. Use of Service</h2>
          <p>Life OS is a personal productivity dashboard. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">3. User Content</h2>
          <p>You retain ownership of all content you create (notes, tasks, bookmarks, journal entries, etc.). By using the service, you grant Life OS a limited license to store and display your content solely for the purpose of providing the service.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">4. Privacy</h2>
          <p>Your privacy is important to us. Please review our <a href="/privacy" className="text-blue-400 hover:underline">Privacy Policy</a> to understand how we collect and use your information.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">5. Limitation of Liability</h2>
          <p>Life OS is provided &quot;as is&quot; without warranties of any kind. We are not liable for any data loss, damages, or interruptions.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">6. Changes to Terms</h2>
          <p>We reserve the right to update these terms at any time. Continued use of the service after changes constitutes acceptance of the new terms.</p>
        </div>
      </div>
    </div>
  )
}
