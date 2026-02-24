import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  domain: process.env.MAIL_DOMAIN || 'tempmail.pro',
  limits: {
    free: { maxMailboxes: 1, maxEmails: 10, expiryHours: 24 },
    pro: { maxMailboxes: 10, maxEmails: 50, expiryHours: 168 },
    business: { maxMailboxes: -1, maxEmails: -1, expiryHours: 720 },
  },
  ai: {
    enabled: process.env.AI_SERVICES_ENABLED === 'true',
    provider: process.env.AI_PROVIDER || 'builtin',
    apiKey: process.env.AI_API_KEY,
  },
  smtp: {
    enabled: process.env.SMTP_INBOUND_ENABLED === 'true',
    port: parseInt(process.env.SMTP_PORT || '2525', 10),
    host: process.env.SMTP_HOST || '0.0.0.0',
    maxSize: parseInt(process.env.SMTP_MAX_SIZE || '10485760', 10), // 10MB
    banner: process.env.SMTP_BANNER || 'TempMail SMTP Service',
  },
}));
