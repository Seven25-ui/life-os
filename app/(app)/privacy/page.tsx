'use client'

import { Shield } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Privacy Policy
        </h1>
      </div>
      <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-8 space-y-6 text-gray-300 leading-relaxed text-sm">
        <p className="text-gray-500">Last updated: December 27, 2026</p>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">1. Information We Collect</h2>
          <p>We collect the information you provide when you create an account (email address, display name, bio, avatar). We also store the content you create (notes, tasks, etc.).</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">2. How We Use Your Information</h2>
          <p>Your information is used solely to provide and improve the Life OS service. We do not sell your data to third parties.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">3. Data Storage</h2>
          <p>Your data is stored securely on Supabase (Postgres). We use Row Level Security (RLS) to ensure that only you can access your own data.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">4. Cookies</h2>
          <p>We use essential cookies for authentication and session management. We do not use tracking cookies.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">5. Your Rights</h2>
          <p>You have the right to access, update, or delete your personal data at any time. You can delete your account or contact us for assistance.</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">6. Contact</h2>
          <p>If you have any questions about this Privacy Policy, please contact us through our GitHub repository.</p>
        </div>
      </div>
    </div>
  )
}
