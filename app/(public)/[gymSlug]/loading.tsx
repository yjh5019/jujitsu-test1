export default function GymLandingLoading() {
  return (
    <div className="max-w-[390px] mx-auto min-h-screen bg-gray-50 animate-pulse">
      <div className="bg-gray-300 h-52" />
      <div className="px-4 pt-8 pb-12 space-y-4">
        <div className="h-7 w-40 bg-gray-200 rounded mx-auto" />
        <div className="h-4 w-56 bg-gray-200 rounded mx-auto" />
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-200 rounded-xl" />
          ))}
        </div>
        <div className="h-14 bg-gray-300 rounded-xl mt-4" />
      </div>
    </div>
  )
}
