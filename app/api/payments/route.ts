import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function requireOwner(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!data || data.role !== 'owner') return null
  return data.gym_id as string
}

// GET /api/payments?month=2026-04&member_id=xxx&status=paid
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const gymId = await requireOwner(supabase)
  if (!gymId) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { searchParams } = request.nextUrl
  const month = searchParams.get('month')    // 'YYYY-MM'
  const memberId = searchParams.get('member_id')
  const status = searchParams.get('status')

  let query = supabase
    .from('payments')
    .select(`
      id, amount, payment_type, status, paid_at, expires_at, created_at,
      toss_order_id, virtual_account_number,
      members(id, name, belt)
    `)
    .eq('gym_id', gymId)
    .order('created_at', { ascending: false })

  if (month) {
    const [y, m] = month.split('-')
    const start = `${y}-${m}-01`
    const lastDay = new Date(Number(y), Number(m), 0).getDate()
    const end = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
    query = query.gte('created_at', start + 'T00:00:00Z').lte('created_at', end + 'T23:59:59Z')
  }
  if (memberId) query = query.eq('member_id', memberId)
  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json({ payments: data })
}

// POST /api/payments  — 수동 결제 등록
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const gymId = await requireOwner(supabase)
  if (!gymId) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const body = await request.json()
  const { member_id, amount, payment_type, paid_at, expires_at } = body

  // 유효성 검사
  if (!member_id) return Response.json({ error: '회원을 선택해주세요.' }, { status: 400 })
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0)
    return Response.json({ error: '올바른 금액을 입력해주세요.' }, { status: 400 })
  if (!['card', 'transfer'].includes(payment_type))
    return Response.json({ error: '결제 방식을 선택해주세요.' }, { status: 400 })
  if (!paid_at || isNaN(Date.parse(paid_at)))
    return Response.json({ error: '결제일을 입력해주세요.' }, { status: 400 })
  if (!expires_at || isNaN(Date.parse(expires_at)))
    return Response.json({ error: '만료일을 입력해주세요.' }, { status: 400 })

  // 해당 회원이 이 도장 소속인지 확인
  const { data: member } = await supabase
    .from('members').select('id').eq('id', member_id).eq('gym_id', gymId).single()
  if (!member) return Response.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 })

  const { data: payment, error } = await supabase
    .from('payments')
    .insert({
      gym_id: gymId,
      member_id,
      amount: Number(amount),
      payment_type,
      status: 'paid',
      paid_at: new Date(paid_at).toISOString(),
      expires_at,
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ payment }, { status: 201 })
}
