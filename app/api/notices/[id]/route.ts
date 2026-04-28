import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { data, error } = await supabase
    .from('notices')
    .select('id, title, content, is_pinned, created_at, updated_at')
    .eq('id', id)
    .eq('gym_id', userData.gym_id)
    .single()

  if (error || !data) return Response.json({ error: '공지사항을 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ notice: data })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (body.title !== undefined) {
    if (!body.title?.trim()) return Response.json({ error: '제목을 입력해주세요.' }, { status: 400 })
    updates.title = body.title.trim()
  }
  if (body.content !== undefined) {
    if (!body.content?.trim()) return Response.json({ error: '내용을 입력해주세요.' }, { status: 400 })
    updates.content = body.content.trim()
  }
  if (body.is_pinned !== undefined) updates.is_pinned = Boolean(body.is_pinned)

  const { data, error } = await supabase
    .from('notices')
    .update(updates)
    .eq('id', id)
    .eq('gym_id', userData.gym_id)
    .select()
    .single()

  if (error || !data) return Response.json({ error: '공지사항을 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ notice: data })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { error } = await supabase
    .from('notices')
    .delete()
    .eq('id', id)
    .eq('gym_id', userData.gym_id)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
