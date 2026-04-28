export default function MemberDetailLoading() {
  return (
    <div className="pb-8 animate-pulse">
      <div className="px-4 pt-6 flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gray-100 rounded-xl" />
        <div className="h-7 w-24 bg-gray-200 rounded flex-1" />
        <div className="h-9 w-12 bg-gray-100 rounded-xl" />
      </div>

      {/* 프로필 카드 스켈레톤 */}
      <div className="mx-4 bg-white rounded-2xl border border-gray-100 p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="h-7 w-20 bg-gray-200 rounded-full" />
          <div className="h-5 w-12 bg-gray-100 rounded" />
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-4 w-16 bg-gray-100 rounded" />
              <div className="h-4 w-24 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 mb-4">
        <div className="h-11 bg-gray-100 rounded-xl" />
      </div>

      {/* 섹션 스켈레톤 */}
      {[...Array(2)].map((_, i) => (
        <div key={i} className="px-4 mb-4">
          <div className="h-4 w-20 bg-gray-200 rounded mb-3" />
          <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
            {[...Array(3)].map((_, j) => (
              <div key={j} className="flex justify-between">
                <div className="h-4 w-32 bg-gray-100 rounded" />
                <div className="h-4 w-16 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
