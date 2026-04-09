// pages/api/vocab/updateStatus.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import redis from '../../../lib/redis';
import prisma from '../../../lib/prisma';
import { getUserIdFromSession } from '../../../lib/auth';

const VALID_STATUSES = new Set(['known', 'fuzzy', 'unknown']);

function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Redis timeout after ${timeoutMs}ms`)), timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const userId = await getUserIdFromSession(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const { bookId, wordId, status } = req.body;
  if (!bookId || !wordId || !status) return res.status(400).json({ message: 'Missing params' });
  if (typeof status !== 'string' || !VALID_STATUSES.has(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const persistence = {
    redis: false,
    database: false,
  };
  const errors: string[] = [];

  try {
    const userKey = `user_progress:${userId}`;
    const tsKey = `user_progress_ts:${userId}`;
    const field = `${bookId}:${wordId}`;
    const now = Date.now().toString();

    await withTimeout(
      redis
        .multi()
        .hset(userKey, field, status)
        .hset(tsKey, field, now)
        .sadd('dirty_users', userId.toString())
        .exec(),
      3000
    );
    persistence.redis = true;
  } catch (error) {
    errors.push(`redis: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (prisma) {
    try {
      await prisma.wordProgress.upsert({
        where: {
          userId_bookId_wordId: {
            userId,
            bookId,
            wordId,
          },
        },
        update: {
          status,
        },
        create: {
          userId,
          bookId,
          wordId,
          status,
        },
      });
      persistence.database = true;
    } catch (error) {
      errors.push(`database: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (errors.length > 0) {
    console.warn('Vocab status persistence warnings:', errors.join(' | '));
  }

  const backendPersisted = persistence.redis || persistence.database;

  return res.status(200).json({
    success: true,
    userId,
    backendPersisted,
    persistence,
    warning: backendPersisted ? null : 'Status saved in browser only until Redis or database is available',
  });
}
