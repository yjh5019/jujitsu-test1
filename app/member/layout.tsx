import type { ReactNode } from 'react'
import MemberBottomNav from '@/components/member/BottomNav'

export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen max-w-[390px] mx-auto bg-gray-50">
      <main className="flex-1 pb-20">{children}</main>
      <MemberBottomNav />
    </div>
  )
}
