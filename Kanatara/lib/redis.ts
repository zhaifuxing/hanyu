import Redis from 'ioredis';

// 本地开发使用 localhost，生产环境使用 Docker 服务名
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redis = new Redis(redisUrl, {
  // 连接超时设置（毫秒）
  connectTimeout: 5000,
  // 命令超时设置（毫秒）
  commandTimeout: 5000,
  // 重试策略
  retryStrategy: (times) => {
    // 最多重试 3 次
    if (times > 3) {
      return null; // 停止重试
    }
    // 指数退避：第一次 100ms，第二次 200ms，第三次 400ms
    return Math.min(times * 100, 400);
  },
  // 静默模式下不抛出过多错误
  lazyConnect: true,
});

// 监听连接事件用于调试
redis.on('error', (err) => {
  console.warn('[Redis] Connection error:', err.message);
});

redis.on('connect', () => {
  console.log('[Redis] Connected successfully');
});

export default redis;