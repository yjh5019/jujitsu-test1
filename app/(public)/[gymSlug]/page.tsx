import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import TrialForm from './TrialForm'

type Params = Promise<{ gymSlug: string }>

export async function generateMetadata({ params }: { params: Params }) {
  const { gymSlug } = await params
  const supabase = createAdminClient()
  const { data: gym } = await supabase
    .from('gyms').select('name').eq('slug', gymSlug).single()

  return {
    title: gym ? `${gym.name} — 무료 체험 신청` : '체험 신청',
  }
}

export default async function GymLandingPage({ params }: { params: Params }) {
  const { gymSlug } = await params
  const supabase = createAdminClient()

  const { data: gym } = await supabase
    .from('gyms')
    .select('id, name, slug, address, phone')
    .eq('slug', gymSlug)
    .single()

  if (!gym) notFound()

  return (
    <div className="max-w-[390px] mx-auto min-h-screen bg-gray-50">
      {/* 도장 헤더 */}
      <div className="bg-gray-900 text-white px-6 pt-16 pb-12 text-center">
        <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <span className="text-3xl">🥋</span>
        </div>
        <h1 className="text-2xl font-black mb-2">{gym.name}</h1>
        {gym.address && (
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {gym.address}
          </p>
        )}
        {gym.phone && (
          <a
            href={`tel:${gym.phone}`}
            className="mt-2 inline-flex items-center gap-1 text-sm text-gray-400 active:text-white"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            {gym.phone}
          </a>
        )}
      </div>

      {/* 체험 신청 폼 */}
      <div className="px-4 pt-8 pb-12">
        <TrialForm gymSlug={gymSlug} gymName={gym.name} />
      </div>
    </div>
  )
}
