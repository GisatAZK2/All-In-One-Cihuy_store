import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import type { NextRequest } from 'next/server';

export interface AdminTokenPayload {
  id: string;
  email: string;
  username?: string;
  role: 'admin' | 'superadmin' | string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
}

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 12);
};

export const verifyPassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateToken = (payload: AdminTokenPayload): string => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '24h' });
};

export const verifyToken = (token: string): AdminTokenPayload | null => {
  try {
    return jwt.verify(token, getJwtSecret()) as AdminTokenPayload;
  } catch {
    return null;
  }
};

export const getTokenFromRequest = (request: NextRequest | Request): string | null => {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  const maybeNextReq = request as NextRequest;
  const adminCookie = maybeNextReq.cookies?.get?.('admin_token')?.value;
  if (adminCookie) {
    return adminCookie;
  }
  return null;
};

export const requireAuth = async (
  request: NextRequest | Request
): Promise<{ user?: AdminTokenPayload; error?: string; status?: number }> => {
  const token = getTokenFromRequest(request);
  if (!token) {
    return { error: 'No token provided', status: 401 };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { error: 'Invalid token', status: 401 };
  }
  if (!['admin', 'superadmin'].includes(payload.role)) {
    return { error: 'Administrator access required', status: 403 };
  }
  return { user: payload };
};

