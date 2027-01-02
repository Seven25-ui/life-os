import OnlineUsersProvider from '@/components/OnlineUsersProvider'
import Sidebar from '@/components/Sidebar'
import Backdrop from '@/components/Backdrop'
import Footer from '@/components/Footer'
import MiniMusicWidget from '@/components/MiniMusicWidget'
import { Suspense } from 'react'
import { MusicPlayerProvider } from '@/components/MusicPlayerProvider'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <OnlineUsersProvider>
    <MusicPlayerProvider>
      <div id="app-shell" className="min-h-screen bg-[#0f0f17] relative overflow-hidden">
        <Backdrop fixed />

        <Suspense fallback={null}><Sidebar /></Suspense>
        <div className="md:ml-64 flex flex-col min-h-screen relative">
          <main className="flex-1 p-4 md:p-8 pt-16 md:pt-8">
            {children}
          </main>
          <Footer />
        </div>
        <Suspense fallback={null}><MiniMusicWidget /></Suspense>
      </div>
    </MusicPlayerProvider>
    </OnlineUsersProvider>
  )
}