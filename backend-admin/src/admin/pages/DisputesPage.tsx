'use client'

import { useEffect, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Scale, Send, ShieldAlert, CheckCircle2, RefreshCw } from 'lucide-react'

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-amber-100 text-amber-800 border-amber-300',
  seller_responded: 'bg-blue-100 text-blue-800 border-blue-300',
  in_mediation: 'bg-orange-100 text-orange-800 border-orange-300',
  resolved_refund_buyer: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  resolved_partial_refund: 'bg-teal-100 text-teal-800 border-teal-300',
  resolved_release_seller: 'bg-slate-100 text-slate-800 border-slate-300',
}

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [msgText, setMsgText] = useState('')
  const [resolutionType, setResolutionType] = useState<'full_refund' | 'partial_refund' | 'release_seller'>('full_refund')
  const [partialAmount, setPartialAmount] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  })

  const fetchDisputes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/disputes', { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setDisputes(Array.isArray(data) ? data : [])
      }
    } catch {
      toast.error('Gagal memuat daftar dispute')
    } finally {
      setLoading(false)
    }
  }

  const openDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/disputes/${id}`, { headers: authHeaders(), credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setSelected(data)
        if (data?.order?.total_price) {
          setPartialAmount(String(Math.round(Number(data.order.total_price) / 2)))
        }
      }
    } catch {
      toast.error('Gagal memuat detail dispute')
    }
  }

  useEffect(() => {
    fetchDisputes()
  }, [])

  useEffect(() => {
    if (!selected?.id) return
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const token = encodeURIComponent(localStorage.getItem('admin_token') || '')
    const ws = new WebSocket(`${proto}://${window.location.host}/ws-dispute?dispute_id=${selected.id}&role=admin&token=${token}`)
    wsRef.current = ws
    ws.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data)
        if (payload.action === 'new_dispute_message' && payload.dispute_id === selected.id) {
          setSelected((prev: any) =>
            prev
              ? {
                  ...prev,
                  messages: [...(prev.messages || []).filter((m: any) => m.id !== payload.message.id), payload.message],
                }
              : prev
          )
        } else if (payload.action === 'dispute_updated' && payload.dispute?.id === selected.id) {
          openDetail(selected.id)
          fetchDisputes()
        }
      } catch {
        // ignore parse errors
      }
    }
    return () => {
      ws.close()
    }
  }, [selected?.id])

  const handleSendMessage = async () => {
    if (!selected?.id || !msgText.trim()) return
    try {
      const res = await fetch(`/api/disputes/${selected.id}/messages`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ body: msgText.trim() }),
      })
      if (res.ok) {
        const created = await res.json()
        setMsgText('')
        setSelected((prev: any) => ({
          ...prev,
          messages: [...(prev.messages || []).filter((m: any) => m.id !== created.id), created],
        }))
      }
    } catch {
      toast.error('Gagal mengirim pesan mediasi')
    }
  }

  const handleResolve = async () => {
    if (!selected?.id) return
    if (!resolutionNotes.trim()) {
      toast.error('Isi catatan keputusan mediasi terlebih dahulu')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(`/api/disputes/${selected.id}/resolve`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          resolution_type: resolutionType,
          refund_amount: resolutionType === 'partial_refund' ? Number(partialAmount || 0) : undefined,
          resolution_notes: resolutionNotes.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal menyelesaikan dispute')
      toast.success('Putusan mediasi & mutasi escrow berhasil dijalankan')
      setResolutionNotes('')
      await openDetail(selected.id)
      await fetchDisputes()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-[#24333C]">
            <Scale className="h-6 w-6 text-[#F47321]" /> Dispute Mediation Center (3-Pihak)
          </h1>
          <p className="text-sm text-muted-foreground">
            Mediasi sengketa Buyer, Seller, dan Admin Mediator dengan pembekuan & rilis escrow otomatis.
          </p>
        </div>
        <Button variant="outline" onClick={fetchDisputes}>
          <RefreshCw className="h-4 w-4 mr-2" /> Muat Ulang
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Daftar Kasus Dispute ({disputes.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[680px] overflow-y-auto">
            {loading ? (
              <p className="text-sm text-muted-foreground">Memuat daftar dispute...</p>
            ) : !disputes.length ? (
              <p className="text-sm text-muted-foreground">Belum ada komplain atau dispute aktif.</p>
            ) : (
              disputes.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => openDetail(d.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selected?.id === d.id
                      ? 'border-[#F47321] bg-[#FFEEB3]/35'
                      : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-sm">Order #{String(d.order_id || '').slice(0, 8)}</span>
                    <Badge className={STATUS_BADGE[d.status] || 'bg-slate-100 text-slate-800'}>
                      {d.status}
                    </Badge>
                  </div>
                  <p className="text-xs font-medium text-muted-foreground">Alasan: {d.reason_category}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{d.description}</p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Ruang Mediasi 3-Pihak & Putusan Escrow</CardTitle>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <div className="py-16 text-center text-muted-foreground text-sm">
                Pilih salah satu kasus dispute di panel kiri untuk membuka ruang mediasi.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#FFEEB3] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#24333C]">
                      Order #{String(selected.order_id || '').slice(0, 8)} — Total Rp{' '}
                      {Number(selected.order?.total_price || 0).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Status Escrow: <strong>{selected.order?.escrow_status || 'frozen'}</strong> | Alasan:{' '}
                      {selected.reason_category}
                    </p>
                  </div>
                  <Badge className={STATUS_BADGE[selected.status] || ''}>{selected.status}</Badge>
                </div>

                {!!selected.evidence_urls?.length && (
                  <div>
                    <p className="text-xs font-semibold mb-1.5">Bukti Pembeli:</p>
                    <div className="flex flex-wrap gap-2">
                      {selected.evidence_urls.map((url: string, idx: number) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs underline text-blue-600 bg-blue-50 px-2 py-1 rounded"
                        >
                          Lampiran #{idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border rounded-lg p-3 bg-muted/20 space-y-2.5 max-h-64 overflow-y-auto">
                  {(selected.messages || []).map((m: any) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg text-xs ${
                        m.sender_role === 'admin'
                          ? 'bg-[#24333C] text-white ml-8'
                          : m.sender_role === 'system'
                            ? 'bg-amber-50 text-amber-900 border border-amber-200 text-center'
                            : m.sender_role === 'seller'
                              ? 'bg-[#B4D7CD]/40 text-[#24333C] mr-8'
                              : 'bg-white border text-[#24333C] mr-8'
                      }`}
                    >
                      <div className="font-bold uppercase text-[10px] opacity-75 mb-0.5">{m.sender_role}</div>
                      <div>{m.body}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Input
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Kirim pesan mediasi ke Buyer & Seller..."
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <Button onClick={handleSendMessage} className="bg-[#24333C] hover:bg-[#1a252c]">
                    <Send className="h-4 w-4 mr-1" /> Kirim
                  </Button>
                </div>

                {!String(selected.status).startsWith('resolved_') ? (
                  <div className="border-t pt-4 space-y-3">
                    <h4 className="text-sm font-semibold flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-[#F47321]" /> Putuskan Hasil Mediasi & Eksekusi Escrow
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'full_refund', label: 'Refund Penuh ke Buyer' },
                        { id: 'partial_refund', label: 'Refund Sebagian (Split)' },
                        { id: 'release_seller', label: 'Rilis Dana ke Seller' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setResolutionType(opt.id as any)}
                          className={`p-2.5 rounded-lg border text-xs font-medium text-left ${
                            resolutionType === opt.id
                              ? 'border-[#F47321] bg-[#F47321]/10 text-[#24333C]'
                              : 'border-border hover:bg-muted/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {resolutionType === 'partial_refund' && (
                      <div>
                        <Label className="text-xs">Nominal Refund ke Pembeli (Rp)</Label>
                        <Input
                          type="number"
                          value={partialAmount}
                          onChange={(e) => setPartialAmount(e.target.value)}
                          placeholder="Contoh: 25000"
                        />
                      </div>
                    )}

                    <div>
                      <Label className="text-xs">Catatan Keputusan Mediator</Label>
                      <Textarea
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        rows={2}
                        placeholder="Tuliskan dasar keputusan untuk Buyer & Seller..."
                      />
                    </div>

                    <Button
                      onClick={handleResolve}
                      disabled={submitting}
                      className="w-full bg-[#F47321] hover:bg-[#d96116] text-white"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      {submitting ? 'Memproses Mutasi Escrow...' : 'Sahkan Putusan & Eksekusi Escrow'}
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    Dispute telah diselesaikan ({selected.resolution_type}): {selected.resolution_notes}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

