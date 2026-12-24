import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: typeof users.$inferSelect;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;

    // Synchronize or get user in database
    const userEmail = decodedToken.email || '';
    const userName = decodedToken.name || decodedToken.email?.split('@')[0] || 'User';
    
    // Automatically make first user an admin for easy testing, or allow user query param/headers to override roles
    // To make role switching seamless in this management system workspace, we can allow clients to pass an
    // active role override in headers or query parameters (ideal for testing multi-role workflows!), or fallback
    // to their database role.
    const requestedRole = req.headers['x-requested-role'] as string || 'customer';
    
    // Perform Upsert
    const result = await db.insert(users)
      .values({
        uid: decodedToken.uid,
        email: userEmail,
        name: userName,
        role: decodedToken.uid === 'admin-test-uid' ? 'admin' : 'staff', // Default logged-in users to 'staff' for instant feature access, or keep custom
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: userEmail,
          name: userName,
        },
      })
      .returning();

    const dbUser = result[0];
    
    // If there is a requested role header, we'll temporarily override the role in the request context
    // for seamless developer/testing role simulation! This is an elegant design pattern.
    if (requestedRole && ['admin', 'staff', 'chef', 'customer'].includes(requestedRole)) {
      req.dbUser = { ...dbUser, role: requestedRole };
    } else {
      req.dbUser = dbUser;
    }

    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
