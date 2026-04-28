export default function MemberHomeLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-5 w-24 bg-gray-200 rounded" />
        <div className="h-9 w-9 bg-gray-200 rounded-full" />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 bg-gray-200 rounded-full" />
        <div className="space-y-2">
          <div className="h-5 w-28 bg-gray-200 rounded" />
          <div className="h-4 w-16 bg-gray-100 rounded" />
        </div>
      </div>
      <div className="h-32 bg-gray-200 rounded-3xl" />
      <div className="h-28 bg-gray-100 rounded-2xl" />
      <div className="h-40 bg-gray-100 rounded-2xl" />
      <div className="h-24 bg-gray-100 rounded-2xl" />
    </div>
  )
}
