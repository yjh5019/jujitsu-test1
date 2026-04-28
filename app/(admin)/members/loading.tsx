import { MemberListSkeleton } from '@/components/admin/MemberList'

export default function MembersLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-7 w-24 bg-gray-200 rounded" />
        <div className="h-9 w-16 bg-gray-200 rounded-xl" />
      </div>
      <div className="h-10 bg-gray-100 rounded-xl" />
      <div className="flex gap-2">
        {[...Array(4)].map((_, i) => <div key={i} className="h-9 w-14 bg-gray-100 rounded-full" />)}
      </div>
      <MemberListSkeleton />
    </div>
  )
}
