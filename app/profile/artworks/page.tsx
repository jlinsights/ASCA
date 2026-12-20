import { Suspense } from 'react'
import { MyArtworksClient } from './my-artworks-client'

export default function MyArtworksPage() {
  return (
    <Suspense
      fallback={<div className='min-h-screen flex items-center justify-center'>Loading...</div>}
    >
      <MyArtworksClient />
    </Suspense>
  )
}
