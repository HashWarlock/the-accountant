import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import walletRoutes from './routes/wallet.js';
import auditRoutes from './routes/audit.js';
import adminRoutes from './routes/admin.js';
import passkeyRoutes from './routes/passkey.js';
import pcRoutes from './routes/pc.js';
import sessionRoutes from './routes/session.js';
import { prisma } from './lib/db.js';
import { isTeeAvailable, getTeeInfo } from './lib/dstack.js';
import { globalRateLimit, adminRateLimit, auditRateLimit } from './middleware/rate-limit.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { initializeSocket } from './socket/index.js';

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 4000;

// Initialize Socket.io
const io = initializeSocket(httpServer);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global rate limiting for all API routes
app.use('/api/', globalRateLimit);

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const teeAvailable = await isTeeAvailable();
    let teeInfo = null;

    if (teeAvailable) {
      try {
        teeInfo = await getTeeInfo();
      } catch (error) {
        console.error('Failed to get TEE info:', error);
      }
    }

    // Test database connection
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      tee: {
        available: teeAvailable,
        info: process.env.EXPOSE_INFO === 'true' ? teeInfo : undefined
      },
      database: {
        connected: true
      },
      environment: process.env.NODE_ENV || 'development',
      appNamespace: process.env.APP_NAMESPACE || 'the-accountant-mobile'
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return res.status(503).json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// API Routes with endpoint-specific rate limiting
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/audit', auditRateLimit, auditRoutes);
app.use('/api/admin', adminRateLimit, adminRoutes);
app.use('/api/passkey', passkeyRoutes);
app.use('/api/pc', pcRoutes);
app.use('/api/session', sessionRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

// Start server with HTTP server (for Socket.io support)
httpServer.listen(PORT, () => {
  console.log(`\n🚀 ========== THE ACCOUNTANT MOBILE API ==========`);
  console.log(`📡 Server running on port ${PORT}`);
  console.log(`🔌 WebSocket enabled at /v1/socket`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 APP Namespace: ${process.env.APP_NAMESPACE || 'the-accountant-mobile'}`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
  console.log(`================================================\n`);

  // Check TEE availability on startup
  isTeeAvailable().then(available => {
    if (available) {
      console.log(`✅ TEE is available and ready`);
    } else {
      console.warn(`⚠️  TEE not available - using development fallback`);
    }
  });

  // Check AI provider configuration
  if (process.env.ANTHROPIC_AUTH_TOKEN || process.env.REDPILL_API_KEY) {
    console.log(`🤖 AI Provider: Redpill AI (TEE-Protected)`);
    console.log(`🔗 Base URL: ${process.env.ANTHROPIC_BASE_URL || 'https://api.redpill.ai'}`);
    console.log(`📦 Model: ${process.env.ANTHROPIC_MODEL || 'openai/gpt-oss-120b'}`);
    console.log(`🛡️  TEE: Nvidia GPU TEE + Intel TDX`);
  } else if (process.env.ANTHROPIC_API_KEY) {
    console.log(`🤖 AI Provider: Anthropic Claude`);
  } else {
    console.log(`⚠️  AI Provider: Not configured (demo mode)`);
    console.log(`   Set ANTHROPIC_AUTH_TOKEN for Redpill or ANTHROPIC_API_KEY for Claude`);
  }
});

export default app;
