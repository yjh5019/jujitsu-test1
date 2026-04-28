export default function TrialLoading() {
  return (
    <div className="px-4 pt-6 pb-8 space-y-4 animate-pulse">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 bg-gray-200 rounded-xl" />
        <div className="h-7 w-36 bg-gray-200 rounded" />
      </div>
      <div className="flex gap-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-9 w-16 bg-gray-200 rounded-full shrink-0" />
        ))}
      </div>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-28 bg-gray-100 rounded-2xl" />
      ))}
    </div>
  )
}
