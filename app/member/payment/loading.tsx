export default function MemberPaymentLoading() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
      <div className="h-7 w-24 bg-gray-200 rounded" />
      <div className="h-36 bg-gray-200 rounded-3xl" />
      <div className="h-24 bg-gray-100 rounded-2xl" />
      <div className="h-14 bg-gray-200 rounded-2xl" />
      <div className="space-y-2 mt-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
