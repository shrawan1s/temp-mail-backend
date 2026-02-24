export const API_CONFIG = {
  PREFIX: 'api/v1',
  VERSION: 'v1',
} as const;

export const REDIS_PREFIXES = {
  BLACKLIST: 'blacklist:',
  SESSION: 'session:',
  RATE_LIMIT: 'rate_limit:',
  MAILBOX: 'mailbox:',
  MAIL_INBOX: 'mail_inbox:',
  MAIL_COUNT: 'mail_count:',
  MAIL_EMAIL: 'mail_email:',
  MAIL_STATS: 'mail_stats:',
} as const;
