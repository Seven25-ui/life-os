import Sidebar from '@/components/Sidebar'
import Footer from '@/components/Footer'
import MiniMusicWidget from '@/components/MiniMusicWidget'
import { MusicPlayerProvider } from '@/components/MusicPlayerProvider'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <MusicPlayerProvider>
      <div id="app-shell" className="min-h-screen bg-[#0f0f17] relative overflow-hidden">
        <div className="fixed top-[-100px] left-[-100px] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="fixed bottom-[-100px] right-[-100px] w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-pink-500/5 rounded-full blur-3xl pointer-events-none" />

        <Sidebar />
        <div className="md:ml-64 flex flex-col min-h-screen relative">
          <main className="flex-1 p-4 md:p-8 pt-16 md:pt-8">
            {children}
          </main>
          <Footer />
        </div>
        <MiniMusicWidget />
      </div>
    </MusicPlayerProvider>
  )
}
