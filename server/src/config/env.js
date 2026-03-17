import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  pgSslMode: process.env.PGSSLMODE || 'require',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  iaUserId: Number(process.env.IA_USER_ID || 4),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h'
};
