import Navbar from '@/components/store/Navbar'
import Footer from '@/components/store/Footer'
import WhatsAppWidget from '@/components/store/WhatsAppWidget'
import SmartPopups from '@/components/store/SmartPopups'
import PageTracker from '@/components/store/PageTracker'
import ChunkErrorRecovery from '@/components/store/ChunkErrorRecovery'

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <ChunkErrorRecovery />
      <PageTracker />
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <WhatsAppWidget />
      <SmartPopups />
    </div>
  )
}
