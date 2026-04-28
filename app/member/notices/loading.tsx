export default function NoticesLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-3 animate-pulse">
      <div className="h-7 w-28 bg-gray-200 rounded mb-4" />
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-14 bg-gray-100 rounded-2xl" />
      ))}
    </div>
  )
}
