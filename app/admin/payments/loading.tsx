export default function PaymentsLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-7 w-24 bg-gray-200 rounded" />
        <div className="h-9 w-16 bg-gray-200 rounded-xl" />
      </div>
      <div className="h-14 bg-white rounded-2xl border border-gray-100" />
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="h-3 w-20 bg-gray-100 rounded mb-3" />
        <div className="h-8 w-28 bg-gray-200 rounded mb-3" />
        <div className="flex gap-4">
          <div className="h-4 w-24 bg-gray-100 rounded" />
          <div className="h-4 w-24 bg-gray-100 rounded" />
        </div>
      </div>
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-100 px-4 py-3">
          <div className="flex justify-between">
            <div>
              <div className="flex gap-2 mb-1.5">
                <div className="h-5 w-12 bg-gray-200 rounded-full" />
                <div className="h-5 w-16 bg-gray-200 rounded" />
              </div>
              <div className="h-3 w-36 bg-gray-100 rounded" />
            </div>
            <div className="text-right">
              <div className="h-5 w-14 bg-gray-200 rounded mb-1 ml-auto" />
              <div className="h-4 w-10 bg-gray-100 rounded ml-auto" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
