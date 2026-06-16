import Navbar from '@/components/store/Navbar'
import Footer from '@/components/store/Footer'
import ErrorState from '@/components/store/ErrorState'

export default function RootNotFound() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <ErrorState
          code="404"
          titleAr="الصفحة غير موجودة"
          titleEn="Page Not Found"
          messageAr="عذراً، الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها أو حذفها."
          messageEn="Sorry, the page you're looking for doesn't exist, may have been moved, or removed."
        />
      </main>
      <Footer />
    </div>
  )
}
