import Sidebar from '@/components/Sidebar'
import Footer from '@/components/Footer'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#0f0f17]">
      <Sidebar />
      <div className="md:ml-64 flex flex-col min-h-screen">
        <main className="flex-1 p-4 md:p-8 pt-16 md:pt-8">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  )
}
