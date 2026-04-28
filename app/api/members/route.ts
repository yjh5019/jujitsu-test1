import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/members?status=active&q=이름
export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { searchParams } = request.nextUrl
  const status = searchParams.get('status') // active | expired | paused | null(전체)
  const q = searchParams.get('q')?.trim()

  let query = supabase
    .from('members')
    .select(`
      id, name, phone, belt, belt_degree, payment_type, status, joined_at, memo,
      payments(expires_at, status)
    `)
    .eq('gym_id', userData.gym_id)
    .order('created_at', { ascending: false })

  if (status) query = query.eq('status', status)
  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
  }

  const { data, error } = await query
  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json({ members: data })
}

// POST /api/members
export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const { name, phone, belt, payment_type, joined_at } = body

  // 유효성 검사
  if (!name?.trim()) return Response.json({ error: '이름을 입력해주세요.' }, { status: 400 })
  if (!phone?.trim()) return Response.json({ error: '전화번호를 입력해주세요.' }, { status: 400 })
  if (!/^01[0-9]{8,9}$/.test(phone.replace(/-/g, ''))) {
    return Response.json({ error: '올바른 전화번호 형식이 아닙니다.' }, { status: 400 })
  }
  if (!['white', 'blue', 'purple', 'brown', 'black'].includes(belt)) {
    return Response.json({ error: '올바른 벨트를 선택해주세요.' }, { status: 400 })
  }
  if (!['card', 'transfer'].includes(payment_type)) {
    return Response.json({ error: '결제 방식을 선택해주세요.' }, { status: 400 })
  }
  if (!joined_at || isNaN(Date.parse(joined_at))) {
    return Response.json({ error: '수강 시작일을 입력해주세요.' }, { status: 400 })
  }

  // 첫 결제 만료일 = 시작일 + 1개월
  const start = new Date(joined_at)
  const expires = new Date(start)
  expires.setMonth(expires.getMonth() + 1)
  const expiresAt = expires.toISOString().split('T')[0]

  // 도장 월 수강료 조회
  const { data: gym } = await supabase
    .from('gyms')
    .select('monthly_fee_card, monthly_fee_transfer')
    .eq('id', userData.gym_id)
    .single()

  const amount = payment_type === 'card'
    ? (gym?.monthly_fee_card ?? 180000)
    : (gym?.monthly_fee_transfer ?? 160000)

  // 트랜잭션: member INSERT → payment INSERT
  const { data: member, error: memberError } = await supabase
    .from('members')
    .insert({
      gym_id: userData.gym_id,
      name: name.trim(),
      phone: phone.replace(/-/g, ''),
      belt,
      payment_type,
      joined_at,
      status: 'active',
    })
    .select()
    .single()

  if (memberError) return Response.json({ error: memberError.message }, { status: 500 })

  await supabase.from('payments').insert({
    gym_id: userData.gym_id,
    member_id: member.id,
    amount,
    payment_type,
    status: 'pending',
    expires_at: expiresAt,
  })

  return Response.json({ member }, { status: 201 })
}
