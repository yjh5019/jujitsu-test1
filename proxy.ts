import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // 세션 갱신 — getUser()를 반드시 호출해야 쿠키가 갱신됨
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // API 라우트는 각 핸들러에서 인증 처리 — proxy는 쿠키 갱신만 담당
  if (pathname.startsWith('/api/')) {
    return supabaseResponse
  }

  // 공개 경로는 통과
  const isPublicPath =
    pathname === '/login' ||
    // /[gymSlug] 패턴 (admin, member, login 제외한 최상위 단일 세그먼트)
    (/^\/[^/]+$/.test(pathname) &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/member') &&
      pathname !== '/login')

  if (isPublicPath) {
    return supabaseResponse
  }

  // 미로그인 → /login
  if (!user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    return NextResponse.redirect(loginUrl)
  }

  // role 조회
  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = userData?.role

  // 관장 전용 경로에 회원 접근 차단
  if (pathname.startsWith('/admin') && role !== 'owner') {
    const url = request.nextUrl.clone()
    url.pathname = role === 'member' ? '/member/home' : '/login'
    return NextResponse.redirect(url)
  }

  // 회원 전용 경로에 관장 접근 차단
  if (pathname.startsWith('/member') && role !== 'member') {
    const url = request.nextUrl.clone()
    url.pathname = role === 'owner' ? '/admin/dashboard' : '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
