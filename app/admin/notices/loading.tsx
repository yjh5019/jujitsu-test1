import { NoticeListSkeleton } from '@/components/admin/NoticeList'

export default function NoticesLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-7 w-24 bg-gray-200 rounded" />
        <div className="h-9 w-16 bg-gray-200 rounded-xl" />
      </div>
      <NoticeListSkeleton />
    </div>
  )
}
