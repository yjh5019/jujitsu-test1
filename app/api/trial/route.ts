import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendTrialRequest } from '@/lib/kakao/index'

// GET /api/trial — 관장 전용 신청 목록
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { searchParams } = request.nextUrl
  const status = searchParams.get('status')

  let query = supabase
    .from('trial_requests')
    .select('id, name, phone, message, status, requested_at')
    .eq('gym_id', userData.gym_id)
    .order('requested_at', { ascending: false })

  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ trials: data })
}

// POST /api/trial — 공개 API (인증 불필요)
export async function POST(request: NextRequest) {
  const supabase = createAdminClient()

  const body = await request.json()
  const { gymSlug, name, phone, message } = body

  if (!gymSlug?.trim()) return Response.json({ error: '도장 정보가 없습니다.' }, { status: 400 })
  if (!name?.trim()) return Response.json({ error: '이름을 입력해주세요.' }, { status: 400 })
  if (!phone?.trim()) return Response.json({ error: '전화번호를 입력해주세요.' }, { status: 400 })

  const cleanPhone = phone.replace(/-/g, '')
  if (!/^01[0-9]{8,9}$/.test(cleanPhone)) {
    return Response.json({ error: '올바른 전화번호를 입력해주세요.' }, { status: 400 })
  }

  // 도장 조회
  const { data: gym } = await supabase
    .from('gyms')
    .select('id, name, owner_id')
    .eq('slug', gymSlug)
    .single()

  if (!gym) return Response.json({ error: '존재하지 않는 도장입니다.' }, { status: 404 })

  // trial_request INSERT
  const { data: trial, error } = await supabase
    .from('trial_requests')
    .insert({
      gym_id: gym.id,
      name: name.trim(),
      phone: cleanPhone,
      message: message?.trim() || null,
      status: 'pending',
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })

  // 관장 카카오 알림 발송
  if (gym.owner_id) {
    const { data: owner } = await supabase
      .from('users')
      .select('phone')
      .eq('id', gym.owner_id)
      .single()

    if (owner?.phone) {
      await sendTrialRequest({
        ownerPhone: owner.phone,
        gymName: gym.name,
        applicantName: name.trim(),
        applicantPhone: cleanPhone,
        message: message?.trim(),
      }).catch(e => console.warn('[trial] 알림 발송 실패:', e.message))
    }
  }

  return Response.json({ trial }, { status: 201 })
}
