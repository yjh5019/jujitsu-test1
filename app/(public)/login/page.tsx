'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type LoginMethod = 'email' | 'phone'

export default function LoginPage() {
  const router = useRouter()
  const [method, setMethod] = useState<LoginMethod>('phone')
  const [value, setValue] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()

    const credentials =
      method === 'email'
        ? { email: value, password }
        : { phone: value, password }

    const { data, error: authError } = await supabase.auth.signInWithPassword(credentials)

    if (authError || !data.user) {
      setError('로그인에 실패했습니다. 아이디/비밀번호를 확인해주세요.')
      setLoading(false)
      return
    }

    // role 조회 후 리다이렉트
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', data.user.id)
      .single()

    if (userData?.role === 'owner') {
      router.push('/admin/dashboard')
    } else if (userData?.role === 'member') {
      router.push('/member/home')
    } else {
      setError('계정 정보를 찾을 수 없습니다. 관리자에게 문의하세요.')
      await supabase.auth.signOut()
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">로그인</h1>
          <p className="mt-2 text-sm text-gray-500">주짓수 도장 관리 서비스</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {/* 로그인 방식 탭 */}
          <div className="flex rounded-lg bg-gray-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => { setMethod('phone'); setValue(''); setError('') }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors min-h-[44px] ${
                method === 'phone'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 active:bg-gray-200'
              }`}
            >
              전화번호
            </button>
            <button
              type="button"
              onClick={() => { setMethod('email'); setValue(''); setError('') }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors min-h-[44px] ${
                method === 'email'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 active:bg-gray-200'
              }`}
            >
              이메일
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-value" className="block text-sm font-medium text-gray-700 mb-1">
                {method === 'phone' ? '전화번호' : '이메일'}
              </label>
              <input
                id="login-value"
                type={method === 'phone' ? 'tel' : 'email'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={method === 'phone' ? '010-0000-0000' : 'example@email.com'}
                required
                autoComplete={method === 'phone' ? 'tel' : 'email'}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호 입력"
                required
                autoComplete="current-password"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base"
              />
            </div>

            {error && (
              <p className="text-sm text-red-500 bg-red-50 rounded-lg px-4 py-3">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gray-900 text-white font-medium rounded-xl min-h-[44px] transition-colors active:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  로그인 중...
                </>
              ) : (
                '로그인'
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
