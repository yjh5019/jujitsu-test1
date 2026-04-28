import { StatsGridSkeleton } from '@/components/admin/DashboardStats'
import { MemberExpireListSkeleton } from '@/components/admin/MemberExpireList'

export default function DashboardLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-6">
      <div className="flex items-center justify-between">
        <div className="h-7 w-24 bg-gray-200 rounded animate-pulse" />
        <div className="h-10 w-10 bg-gray-100 rounded-xl animate-pulse" />
      </div>

      <StatsGridSkeleton />

      <section>
        <div className="h-4 w-20 bg-gray-200 rounded mb-3 animate-pulse" />
        <div className="grid grid-cols-3 gap-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-2xl border border-gray-100 animate-pulse" />
          ))}
        </div>
      </section>

      <section>
        <div className="h-4 w-32 bg-gray-200 rounded mb-3 animate-pulse" />
        <MemberExpireListSkeleton />
      </section>
    </div>
  )
}
