export default function NoticeEditLoading() {
  return (
    <div className="px-4 pt-6 pb-8 space-y-4 animate-pulse">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 bg-gray-200 rounded-xl" />
        <div className="h-7 w-24 bg-gray-200 rounded" />
      </div>
      <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        <div className="h-4 w-16 bg-gray-200 rounded" />
        <div className="h-11 bg-gray-100 rounded-xl" />
      </div>
      <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        <div className="h-4 w-16 bg-gray-200 rounded" />
        <div className="h-32 bg-gray-100 rounded-xl" />
      </div>
      <div className="h-14 bg-gray-200 rounded-xl" />
    </div>
  )
}
