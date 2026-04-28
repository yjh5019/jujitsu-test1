import Link from 'next/link'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ message?: string; code?: string }>

export default async function PaymentFailPage({ searchParams }: { searchParams: SearchParams }) {
  const { message, code } = await searchParams

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
      <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.07 16.5C2.3 17.333 3.262 19 4.8 19z" />
        </svg>
      </div>
      <h1 className="text-xl font-black text-gray-900 mb-2">결제가 취소되었습니다</h1>
      <p className="text-sm text-gray-500 mb-1">
        {message ?? '결제 중 문제가 발생했습니다.'}
      </p>
      {code && (
        <p className="text-xs text-gray-400 mb-8">오류 코드: {code}</p>
      )}
      <Link
        href="/member/payment"
        className="w-full max-w-xs py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] flex items-center justify-center active:bg-gray-700 mt-8"
      >
        다시 시도
      </Link>
    </div>
  )
}
