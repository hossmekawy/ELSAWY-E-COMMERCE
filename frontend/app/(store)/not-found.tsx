import ErrorState from '@/components/store/ErrorState'

export default function NotFound() {
  return (
    <ErrorState
      code="404"
      titleAr="الصفحة غير موجودة"
      titleEn="Page Not Found"
      messageAr="عذراً، الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها أو حذفها."
      messageEn="Sorry, the page you're looking for doesn't exist, may have been moved, or removed."
    />
  )
}
