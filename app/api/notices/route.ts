import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 3600

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { data, error } = await supabase
    .from('notices')
    .select('id, title, content, is_pinned, created_at, updated_at')
    .eq('gym_id', userData.gym_id)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ notices: data })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const { title, content, is_pinned } = body

  if (!title?.trim()) return Response.json({ error: '제목을 입력해주세요.' }, { status: 400 })
  if (!content?.trim()) return Response.json({ error: '내용을 입력해주세요.' }, { status: 400 })

  const { data, error } = await supabase
    .from('notices')
    .insert({
      gym_id: userData.gym_id,
      title: title.trim(),
      content: content.trim(),
      is_pinned: Boolean(is_pinned),
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ notice: data }, { status: 201 })
}
