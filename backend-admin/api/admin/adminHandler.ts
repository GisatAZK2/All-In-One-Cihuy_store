import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { OAuth2Client } from 'google-auth-library'
import { hashPassword, verifyPassword, generateToken, requireAuth } from '@/lib/auth'
const AdminModel = require('@api/models/AdminModel')
const SellerModel = require('@api/models/SellerModel')
const CategoryModel = require('@api/models/CategoryModel')
const DiscountModel = require('@api/models/DiscountModel')
const DisputeModel = require('@api/models/DisputeModel')
const EscrowLedgerModel = require('@api/models/EscrowLedgerModel')
const GrowthModel = require('@api/models/GrowthModel')
const KycAuditModel = require('@api/models/KycAuditModel')
const NotificationModel = require('@api/models/NotificationModel')
const { uploadFile } = require('@api/services/storageService')

// Admin accounts are provisioned via database migration/seeding or existing admin; startup never creates default credentials.
export async function GET(request, { params }) {
  const path = (await params)?.path || []
  const pathname = path.join('/')

  try {
    if (pathname === 'auth/me') {
      const authResult = await requireAuth(request)
      if (authResult.error) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
      }
      return NextResponse.json({ user: authResult.user })
    }

    if (pathname !== 'setup') {
      const routeAuth = await requireAuth(request)
      if (routeAuth.error) {
        return NextResponse.json({ error: routeAuth.error }, { status: routeAuth.status })
      }
    }

    if (pathname === 'sellers') {
      const data = await SellerModel.findAll('*')
      const sorted = [...data].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      return NextResponse.json(sorted)
    }

    if (pathname.startsWith('sellers/') && path.length === 2) {
      const seller = await SellerModel.findById(path[1])
      if (!seller) return NextResponse.json({ error: 'Seller not found' }, { status: 404 })
      return NextResponse.json(seller)
    }

    if (pathname === 'categories') {
      const data = await CategoryModel.findAll()
      const sorted = [...data].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      return NextResponse.json(sorted)
    }

    if (pathname.startsWith('categories/') && path.length === 2) {
      const category = await CategoryModel.findById(path[1])
      if (!category) return NextResponse.json({ error: 'Category not found' }, { status: 404 })
      return NextResponse.json(category)
    }

    if (pathname === 'events') {
      const data = await DiscountModel.findAllEvents({ orderBy: 'created_at', ascending: false })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('events/') && path.length === 2) {
      const event = await DiscountModel.findEventById(path[1])
      if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
      return NextResponse.json(event)
    }

    if (pathname === 'admins') {
      const data = await AdminModel.listAdmins()
      return NextResponse.json(data)
    }

    if (pathname === 'setup') {
      return NextResponse.json({
        message: 'Manual setup or SQL migration available',
        instructions: [
          '1. Choose DB_PROVIDER in .env (supabase, postgres, mysql, or sqlite)',
          '2. For SQL providers, run: npm run db:migrate (or set DB_AUTO_MIGRATE=true)',
          '3. For Supabase, run SQL setup for superadmin and marketplace tables in SQL Editor:',
          '',
          'CREATE TABLE IF NOT EXISTS superadmin (',
          '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
          '  username VARCHAR(255) UNIQUE NOT NULL,',
          '  email VARCHAR(255) UNIQUE NOT NULL,',
          '  password VARCHAR(255) NOT NULL,',
          "  role VARCHAR(50) DEFAULT 'admin',",
          '  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),',
          '  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()',
          ');',
          '',
          '4. Provision an administrator account using your approved secure process.',
        ],
      })
    }

    if (pathname === 'stats') {
      const stats = await AdminModel.getStatsCounts()
      return NextResponse.json(stats)
    }

    if (pathname === 'analytics') {
      const analytics = await AdminModel.getAnalytics()
      return NextResponse.json(analytics)
    }

    if (pathname === 'seller-deletion-requests') {
      const data = await AdminModel.listSellerDeletionRequests()
      return NextResponse.json(data)
    }

    if (pathname === 'seller-balance-transactions') {
      const data = await AdminModel.listAllSellerBalanceTransactions()
      return NextResponse.json(data)
    }

    if (pathname === 'seller-balances') {
      const data = await AdminModel.listAllSellerBalances()
      return NextResponse.json(data)
    }

    if (pathname === 'escrows') {
      const status = request.nextUrl?.searchParams?.get('status') || undefined
      const data = await EscrowLedgerModel.listEscrows({ status, limit: 200 })
      return NextResponse.json(data)
    }

    if (pathname === 'commissions') {
      const data = await EscrowLedgerModel.listCommissionRules()
      return NextResponse.json(data)
    }

    if (pathname === 'disputes') {
      const status = request.nextUrl?.searchParams?.get('status') || undefined
      const data = await DisputeModel.listAll({ status })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('disputes/') && path.length === 2) {
      const data = await DisputeModel.findById(path[1])
      if (!data) return NextResponse.json({ error: 'Dispute not found' }, { status: 404 })
      return NextResponse.json(data)
    }

    if (pathname === 'kyc') {
      const status = request.nextUrl?.searchParams?.get('status') || undefined
      const data = await KycAuditModel.listAllKyc({ status })
      return NextResponse.json(data)
    }

    if (pathname === 'chats') {
      const data = await KycAuditModel.listAdminCsChats()
      return NextResponse.json(data)
    }

    if (pathname.startsWith('chats/') && path.length === 3 && path[2] === 'messages') {
      const data = await KycAuditModel.getAdminChatMessages(path[1])
      return NextResponse.json(data)
    }

    if (pathname === 'audit-logs') {
      const data = await NotificationModel.listAdminAuditLogs({ limit: 200 })
      return NextResponse.json(data)
    }

    if (pathname === 'notifications') {
      const auth = await requireAuth(request)
      const recipientId = auth.user?.id || 'all'
      const data = await NotificationModel.listForRecipient('admin', String(recipientId), 50)
      return NextResponse.json(data)
    }

    if (pathname === 'vouchers') {
      const data = await GrowthModel.listVouchers({})
      return NextResponse.json(data)
    }

    if (pathname === 'railway/status') {
      try {
        const response = await fetch('https://backboard.railway.com/graphql/v2', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RAILWAY_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `
              query GetProject($projectId: String!) {
                project(id: $projectId) {
                  id
                  name
                  environments {
                    nodes {
                      id
                      name
                      deployments {
                        edges {
                          node {
                            id
                            status
                            createdAt
                          }
                        }
                      }
                    }
                  }
                }
              }
            `,
            variables: { projectId: process.env.RAILWAY_PROJECT_ID },
          }),
        })
        const data = await response.json()
        return NextResponse.json(data)
      } catch (error) {
        console.error('Railway status error:', error)
        return NextResponse.json({ error: 'Failed to fetch Railway status' }, { status: 500 })
      }
    }

    if (pathname === 'railway/metrics') {
      try {
        const response = await fetch('https://backboard.railway.com/graphql/v2', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RAILWAY_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `
              query GetServiceMetrics($serviceId: String!) {
                serviceInstance(serviceId: $serviceId) {
                  id
                  serviceName
                  latestDeployment {
                    id
                    status
                    createdAt
                  }
                }
              }
            `,
            variables: { serviceId: process.env.RAILWAY_SERVICE_ID },
          }),
        })
        const data = await response.json()
        return NextResponse.json(data)
      } catch (error) {
        console.error('Railway metrics error:', error)
        return NextResponse.json({ error: 'Failed to fetch Railway metrics' }, { status: 500 })
      }
    }

    if (pathname === 'railway/logs') {
      try {
        const response = await fetch('https://backboard.railway.com/graphql/v2', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RAILWAY_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `
              query GetLogs($projectId: String!, $environmentId: String!, $serviceId: String!) {
                logs(projectId: $projectId, environmentId: $environmentId, serviceId: $serviceId, filter: {}, limit: 100) {
                  edges {
                    node {
                      timestamp
                      message
                      severity
                    }
                  }
                }
              }
            `,
            variables: {
              projectId: process.env.RAILWAY_PROJECT_ID,
              environmentId: process.env.RAILWAY_ENVIRONMENT_ID,
              serviceId: process.env.RAILWAY_SERVICE_ID,
            },
          }),
        })
        const data = await response.json()
        return NextResponse.json(data)
      } catch (error) {
        console.error('Railway logs error:', error)
        return NextResponse.json({ error: 'Failed to fetch Railway logs' }, { status: 500 })
      }
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request, { params }) {
  const path = (await params)?.path || []
  const pathname = path.join('/')

  try {
    if (
      pathname !== 'auth/login' &&
      pathname !== 'auth/login/google' &&
      pathname !== 'auth/logout' &&
      pathname !== 'setup'
    ) {
      const routeAuth = await requireAuth(request)
      if (routeAuth.error) {
        return NextResponse.json({ error: routeAuth.error }, { status: routeAuth.status })
      }
    }

    if (pathname === 'upload') {
      try {
        const formData = await request.formData()
        const file = formData.get('file')
        const bucket = formData.get('bucket') || 'uploads'
        const folder = formData.get('folder') || 'files'

        if (!file) {
          return NextResponse.json({ error: 'No file provided' }, { status: 400 })
        }

        const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
        const filePath = `${folder}/${fileName}`
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        const publicUrl = await uploadFile({
          bucket,
          filePath,
          buffer,
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        })

        return NextResponse.json({
          success: true,
          url: publicUrl,
          path: filePath,
        })
      } catch (error) {
        console.error('Upload error:', error)
        return NextResponse.json({ error: error.message || 'Upload failed' }, { status: 500 })
      }
    }

    if (pathname === 'auth/logout') {
      const res = NextResponse.json({ success: true })
      res.cookies.set('admin_token', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
      return res
    }

    const body = await request.json()

    if (pathname === 'auth/login/google') {
      const credential = body?.credential || body?.idToken
      if (!credential || typeof credential !== 'string') {
        return NextResponse.json({ error: 'Token Google tidak ditemukan.' }, { status: 400 })
      }

      const googleClientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
      if (!googleClientId) {
        return NextResponse.json({ error: 'GOOGLE_CLIENT_ID belum dikonfigurasi di server.' }, { status: 500 })
      }

      let payload: any
      try {
        const oauthClient = new OAuth2Client(googleClientId)
        const ticket = await oauthClient.verifyIdToken({
          idToken: credential,
          audience: googleClientId,
        })
        payload = ticket.getPayload()
      } catch {
        return NextResponse.json({ error: 'Token Google tidak valid atau kedaluwarsa.' }, { status: 401 })
      }

      if (!payload?.email || !payload.email_verified) {
        return NextResponse.json({ error: 'Email Google belum terverifikasi.' }, { status: 403 })
      }

      const admin = await AdminModel.findSuperadminByEmail(payload.email)
      if (!admin || !['admin', 'superadmin'].includes(String(admin.role || '').toLowerCase())) {
        return NextResponse.json(
          { error: 'Akun Google ini tidak terdaftar atau tidak memiliki role Admin.' },
          { status: 403 }
        )
      }

      const token = generateToken({
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      })

      const proto = request.headers.get('x-forwarded-proto') || ''
      const isHttps = request.url.startsWith('https://') || proto.split(',')[0].trim() === 'https'
      const res = NextResponse.json({
        token,
        user: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
        },
      })
      res.cookies.set('admin_token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        path: '/',
        maxAge: 60 * 60 * 24,
      })
      return res
    }

    if (pathname === 'auth/login') {
      const { username, password } = body
      const admin = await AdminModel.findSuperadminByUsername(username)
      if (!admin) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
      }

      const isValidPassword = await verifyPassword(password, admin.password)
      if (!isValidPassword) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
      }

      const token = generateToken({
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      })

      const proto = request.headers.get('x-forwarded-proto') || ''
      const isHttps = request.url.startsWith('https://') || proto.split(',')[0].trim() === 'https'
      const res = NextResponse.json({
        token,
        user: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
        },
      })
      res.cookies.set('admin_token', token, {
        httpOnly: true,
        secure: isHttps,
        sameSite: isHttps ? 'none' : 'lax',
        path: '/',
        maxAge: 24 * 60 * 60,
      })
      return res
    }

    if (pathname === 'sellers') {
      const data = await SellerModel.create({
        id: uuidv4(),
        ...body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname === 'categories') {
      const data = await CategoryModel.create({
        id: uuidv4(),
        ...body,
      })
      return NextResponse.json(data)
    }

    if (pathname === 'events') {
      const data = await DiscountModel.createEvent({
        id: uuidv4(),
        ...body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname === 'admins') {
      const hashedPass = await hashPassword(body.password)
      const data = await AdminModel.createAdmin({
        id: uuidv4(),
        username: body.username,
        email: body.email,
        password: hashedPass,
        role: body.role || 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname === 'seller-deletion-requests') {
      const data = await AdminModel.createSellerDeletionRequest({
        id: uuidv4(),
        seller_id: body.seller_id,
        reason: body.reason,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname === 'commissions') {
      const auth = await requireAuth(request)
      const feePercentage =
        body.fee_percentage != null
          ? Number(body.fee_percentage)
          : Number(body.fee_bps || 250) / 100
      const data = await EscrowLedgerModel.upsertCommissionRule({
        id: body.id,
        category_id: body.category_id || null,
        name: body.name,
        fee_percentage: feePercentage,
        flat_fee: Number(body.flat_fee || 0),
        is_active: body.is_active !== false,
      })
      await NotificationModel.logAdminAudit({
        adminId: auth.user?.id || 'admin',
        action: 'commission.upsert',
        targetType: 'platform_commission_rules',
        targetId: data?.id,
        details: { name: body.name, fee_percentage: feePercentage },
      }).catch(() => {})
      return NextResponse.json(data)
    }

    if (pathname.startsWith('disputes/') && path.length === 3 && path[2] === 'messages') {
      const auth = await requireAuth(request)
      const msg = await DisputeModel.addMessage({
        disputeId: path[1],
        senderRole: 'admin',
        senderId: auth.user?.id || 'admin',
        body: body.body,
        attachmentUrl: body.attachment_url || null,
      })
      return NextResponse.json(msg)
    }

    if (pathname.startsWith('disputes/') && path.length === 3 && path[2] === 'resolve') {
      const auth = await requireAuth(request)
      const resolved = await DisputeModel.adminResolve({
        disputeId: path[1],
        adminId: auth.user?.id || 'admin',
        resolutionType: body.resolution_type,
        refundAmount: body.refund_amount,
        resolutionNotes: body.resolution_notes || 'Diselesaikan oleh Admin Mediator',
      })
      return NextResponse.json(resolved)
    }

    if (pathname.startsWith('kyc/') && path.length === 3 && path[2] === 'review') {
      const auth = await requireAuth(request)
      const data = await KycAuditModel.reviewKyc({
        kycId: path[1],
        adminId: auth.user?.id || 'admin',
        decision: body.decision,
        notes: body.notes,
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('sellers/') && path.length === 3 && path[2] === 'suspend') {
      const auth = await requireAuth(request)
      const data = await KycAuditModel.suspendSeller({
        sellerId: path[1],
        adminId: auth.user?.id || 'admin',
        reason: body.reason || 'Pelanggaran kebijakan marketplace',
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('sellers/') && path.length === 3 && path[2] === 'restore') {
      const auth = await requireAuth(request)
      const data = await KycAuditModel.restoreSeller({
        sellerId: path[1],
        adminId: auth.user?.id || 'admin',
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('chats/') && path.length === 3 && path[2] === 'messages') {
      const auth = await requireAuth(request)
      const adminId = auth.user?.id || 'admin'
      const msg = await KycAuditModel.sendAdminChatMessage({
        chatId: path[1],
        adminId: String(adminId),
        body: body.body,
      })
      try {
        const hub = (global as any).__cihuyChatHub
        if (hub) hub.broadcastChat(path[1], { action: 'new_message', ...msg })
      } catch {
        // ignore ws broadcast fallback
      }
      return NextResponse.json(msg)
    }

    if (pathname === 'notifications/read-all') {
      const auth = await requireAuth(request)
      const recipientId = auth.user?.id || 'all'
      await NotificationModel.markAllAsRead('admin', String(recipientId))
      return NextResponse.json({ success: true })
    }

    if (pathname === 'vouchers') {
      const auth = await requireAuth(request)
      const voucher = await GrowthModel.createVoucher({
        ...body,
        scope: 'platform',
        seller_id: body.seller_id || null,
      })
      await NotificationModel.logAdminAudit({
        adminId: auth.user?.id || 'admin',
        action: 'voucher.create',
        targetType: 'vouchers',
        targetId: voucher?.id,
        details: { code: voucher?.code },
      }).catch(() => {})
      return NextResponse.json(voucher)
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request, { params }) {
  const path = (await params)?.path || []
  const pathname = path.join('/')

  try {
    const authResult = await requireAuth(request)
    if (authResult.error) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    if (pathname === 'auth/logout') {
      const res = NextResponse.json({ success: true })
      res.cookies.set('admin_token', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
      return res
    }

    const body = await request.json()

    if (pathname.startsWith('sellers/') && path.length === 2) {
      const data = await SellerModel.updateById(path[1], {
        ...body,
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('categories/') && path.length === 2) {
      const data = await CategoryModel.updateById(path[1], {
        ...body,
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('events/') && path.length === 2) {
      const data = await DiscountModel.updateEventById(path[1], {
        ...body,
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('admins/') && path.length === 2) {
      const updateData: Record<string, any> = {
        username: body.username,
        email: body.email,
        role: body.role,
        updated_at: new Date().toISOString(),
      }
      if (body.password) {
        updateData.password = await hashPassword(body.password)
      }
      const data = await AdminModel.updateAdmin(path[1], updateData)
      return NextResponse.json(data)
    }

    if (pathname.startsWith('seller-deletion-requests/') && path.length === 2) {
      const data = await AdminModel.updateSellerDeletionRequest(path[1], {
        status: body.status,
        admin_notes: body.admin_notes || null,
        updated_at: new Date().toISOString(),
      })
      return NextResponse.json(data)
    }

    if (pathname.startsWith('vouchers/') && path.length === 2) {
      const data = await GrowthModel.updateVoucher(path[1], body)
      return NextResponse.json(data)
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  const path = (await params)?.path || []
  const pathname = path.join('/')

  try {
    const authResult = await requireAuth(request)
    if (authResult.error) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    if (pathname.startsWith('sellers/') && path.length === 2) {
      await SellerModel.deleteWithMode(path[1], 'account-only')
      return NextResponse.json({ success: true })
    }

    if (pathname.startsWith('categories/') && path.length === 2) {
      await CategoryModel.deleteById(path[1])
      return NextResponse.json({ success: true })
    }

    if (pathname.startsWith('events/') && path.length === 2) {
      await DiscountModel.deleteEventById(path[1])
      return NextResponse.json({ success: true })
    }

    if (pathname.startsWith('admins/') && path.length === 2) {
      await AdminModel.deleteAdmin(path[1])
      return NextResponse.json({ success: true })
    }

    if (pathname.startsWith('vouchers/') && path.length === 2) {
      await GrowthModel.deleteVoucher(path[1])
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
