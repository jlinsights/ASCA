import type { ReactNode } from 'react'
import '@/components/auth/member-profile.css'

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <div className='member-workspace-shell'>{children}</div>
}
