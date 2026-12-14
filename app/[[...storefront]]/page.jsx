'use client'

import dynamic from 'next/dynamic'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from '@/components/legacy-head'
import { useEffect, useState } from 'react'

const Storefront = dynamic(() => import('@/features/storefront/App'), { ssr: false })

export default function StorefrontEntry() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!ready) return <main className="app-boot" aria-label="Memuat Cihuy Store"><span className="boot-mark">C</span><span>Menyiapkan Cihuy Store…</span></main>
  return <HelmetProvider><BrowserRouter><Storefront /></BrowserRouter></HelmetProvider>
}