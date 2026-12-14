'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

const SellerPortal = dynamic(() => import('@/features/seller/App'), { ssr: false })

export default function SellerEntry() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!ready) return <main className="app-boot" aria-label="Memuat dashboard seller"><span className="boot-mark">C</span><span>Menyiapkan Seller Center…</span></main>
  return <SellerPortal />
}