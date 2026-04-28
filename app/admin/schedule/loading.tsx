import { ScheduleListSkeleton } from '@/components/admin/ScheduleList'

export default function ScheduleLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-7 w-28 bg-gray-200 rounded" />
      </div>
      <ScheduleListSkeleton />
    </div>
  )
}
