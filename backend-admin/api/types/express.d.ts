import type { Request } from 'express';

export interface ResolvedSellerInfo {
  id: string;
  seller_id: string;
  email: string;
  store_name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: Record<string, any>;
      seller?: Record<string, any>;
      resolvedSellerInfo?: ResolvedSellerInfo;
      clientIp?: string;
    }
  }
}

export type AuthenticatedRequest = Request;

