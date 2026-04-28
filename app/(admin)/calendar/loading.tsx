import { PaymentCalendarSkeleton } from '@/components/admin/PaymentCalendar'

export default function CalendarLoading() {
  return (
    <div className="px-4 pt-6 pb-4">
      <div className="mb-6 animate-pulse">
        <div className="h-7 w-28 bg-gray-200 rounded" />
        <div className="h-3 w-40 bg-gray-100 rounded mt-1" />
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <PaymentCalendarSkeleton />
      </div>
    </div>
  )
}
