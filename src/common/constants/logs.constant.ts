export const LOG_MESSAGES = {
  // Server
  SERVER_STARTED: (port: number) =>
    `🚀 Server running on http://localhost:${port}`,
  API_AVAILABLE: (port: number, prefix: string) =>
    `📚 API available at http://localhost:${port}/${prefix}`,

  // Database
  DB_CONNECTED: '✅ Connected to PostgreSQL database',
  DB_DISCONNECTED: 'Disconnected from PostgreSQL database',
  DB_CONNECTION_FAILED: (attempt: number, max: number, msg: string) =>
    `Database connection attempt ${attempt}/${max} failed: ${msg}`,
  DB_RETRY: (delay: number) => `Retrying in ${delay / 1000} seconds...`,
  DB_MAX_RETRIES_FAILED: 'Failed to connect to database after maximum retries',

  // Redis
  REDIS_CONNECTED: 'Connected to Redis',
  REDIS_CONNECTED_ATTEMPT: (attempt: number) =>
    `Redis connected successfully on attempt ${attempt}`,
  REDIS_DISCONNECTED: 'Disconnected from Redis',
  REDIS_ERROR: (message: string) => `Redis error: ${message}`,
  REDIS_RECONNECTING: 'Reconnecting to Redis...',
  REDIS_CONNECTION_CLOSED: 'Redis connection closed',
  REDIS_CONNECTION_FAILED: (attempt: number, max: number, msg: string) =>
    `Redis connection attempt ${attempt}/${max} failed: ${msg}`,
  REDIS_RETRY: (delay: number) => `Retrying in ${delay / 1000} seconds...`,
  REDIS_MAX_RETRIES_FAILED: (max: number) =>
    `Failed to connect to Redis after ${max} attempts. Check REDIS_HOST, REDIS_PORT, REDIS_USERNAME, and REDIS_PASSWORD.`,

  // Auth - Success
  USER_REGISTERED: (email: string) => `User registered: ${email}`,
  USER_LOGGED_IN: (email: string) => `User logged in: ${email}`,
  EMAIL_VERIFIED: (email: string) => `Email verified: ${email}`,
  OAUTH_LOGIN: (email: string, provider: string) =>
    `OAuth login: ${email} via ${provider}`,
  USER_DELETED: (userId: string) => `User ${userId} deleted`,

  // Auth - Errors
  REGISTRATION_ERROR: 'Registration error',
  VERIFY_EMAIL_ERROR: 'Verify email error',
  RESEND_VERIFICATION_ERROR: 'Resend verification error',
  LOGIN_ERROR: 'Login error',
  LOGOUT_ERROR: 'Logout error',
  TOKEN_REFRESH_ERROR: 'Token refresh error',
  TOKEN_REVOKE_ERROR: 'Error revoking access token',
  OAUTH_ERROR: 'OAuth error',
  GET_USER_ERROR: 'Get user error',
  UPDATE_USER_ERROR: 'Update user error',
  PASSWORD_RESET_REQUEST_ERROR: 'Password reset request error',
  PASSWORD_RESET_ERROR: 'Password reset error',
  GET_SETTINGS_ERROR: 'Get settings error',
  UPDATE_SETTINGS_ERROR: 'Update settings error',
  CHANGE_PASSWORD_ERROR: 'Change password error',
  DELETE_ACCOUNT_ERROR: 'Delete account error',

  // OAuth
  OAUTH_GOOGLE_TOKEN_FAILED: 'Google token exchange failed',
  OAUTH_GOOGLE_USER_FAILED: 'Google user info fetch failed',
  OAUTH_GOOGLE_ERROR: 'Google OAuth error',
  OAUTH_GITHUB_TOKEN_FAILED: 'GitHub token exchange failed',
  OAUTH_GITHUB_USER_FAILED: 'GitHub user info fetch failed',
  OAUTH_GITHUB_NO_EMAIL: 'Could not get email from GitHub',
  OAUTH_GITHUB_ERROR: 'GitHub OAuth error',

  // Payment
  ORDER_CREATED: (orderId: string, userId: string, plan: string) =>
    `Order created: ${orderId} for user ${userId}, plan ${plan}`,
  PAYMENT_VERIFIED: (orderId: string, userId: string, plan: string) =>
    `Payment verified: ${orderId}, User ${userId} upgraded to ${plan}`,
  PAYMENT_INVALID_SIGNATURE: (orderId: string) =>
    `Invalid signature for order ${orderId}`,
  PAYMENT_USER_MISMATCH: (expected: string, got: string) =>
    `User mismatch: expected ${expected}, got ${got}`,

  // Email
  EMAIL_NOT_CONFIGURED: 'Brevo API not configured, skipping email send',
  EMAIL_DEV_VERIFICATION: (to: string, code: string) =>
    `[DEV] Verification code for ${to}: ${code}`,
  EMAIL_DEV_RESET: (to: string, link: string) =>
    `[DEV] Password reset link for ${to}: ${link}`,
  EMAIL_VERIFICATION_SENT: (to: string) => `Verification email sent to ${to}`,
  EMAIL_RESET_SENT: (to: string) => `Password reset email sent to ${to}`,
  EMAIL_SEND_FAILED: (to: string) => `Failed to send email to ${to}`,
  EMAIL_PAYMENT_SENT: (to: string) =>
    `Payment confirmation email sent to ${to}`,
  EMAIL_DEV_PAYMENT: (to: string, plan: string) =>
    `[DEV] Payment success email for ${to}: plan ${plan}`,

  // Exceptions
  UNHANDLED_EXCEPTION: (message: string) => `Unhandled exception: ${message}`,

  // Rate Limiting
  RATE_LIMIT_EXCEEDED: (ip: string) => `Rate limit exceeded for IP: ${ip}`,

  // Mail
  MAILBOX_CREATED: (address: string, userId: string) =>
    `Mailbox created: ${address} for user ${userId}`,
  MAILBOX_DELETED: (mailboxId: string) => `Mailbox deleted: ${mailboxId}`,
  MAILBOX_REFRESHED: (mailboxId: string) => `Mailbox refreshed: ${mailboxId}`,
  MAILBOX_EXPIRED_CLEANUP: (count: number) =>
    `Cleaned up ${count} expired mailboxes`,
  MAIL_CREATE_ERROR: 'Mailbox creation error',
  MAIL_GET_ERROR: 'Get mailbox error',
  MAIL_LIST_ERROR: 'List mailboxes error',
  MAIL_DELETE_ERROR: 'Delete mailbox error',
  MAIL_REFRESH_ERROR: 'Refresh mailbox error',
  MAIL_INBOX_ERROR: 'Inbox fetch error',
  MAIL_EMAIL_ERROR: 'Email operation error',
  MAIL_DELIVER_ERROR: 'Email delivery error',
  MAIL_CLEANUP_ERROR: 'Mailbox cleanup error',

  // SMTP Server
  SMTP_STARTED: (port: number) => `📬 SMTP server listening on port ${port}`,
  SMTP_STOPPED: 'SMTP server stopped',
  SMTP_DISABLED: 'SMTP inbound is disabled — skipping SMTP server start',
  SMTP_CONNECTION: (remoteAddress: string) =>
    `SMTP connection from ${remoteAddress}`,
  SMTP_EMAIL_RECEIVED: (from: string, to: string) =>
    `Email received: ${from} → ${to}`,
  SMTP_RECIPIENT_NOT_FOUND: (address: string) =>
    `SMTP rejected — no active mailbox for ${address}`,
  SMTP_EMAIL_STORED: (emailId: string, mailboxId: string) =>
    `Email ${emailId} stored in mailbox ${mailboxId}`,
  SMTP_PARSE_ERROR: 'Failed to parse incoming email',
  SMTP_START_ERROR: 'Failed to start SMTP server',
  SMTP_DELIVERY_FAILED: (address: string) =>
    `Failed to deliver email to ${address}`,

  // Scheduler
  SCHEDULER_EXPIRED_CLEANUP: (count: number) =>
    `Scheduled cleanup: marked ${count} mailboxes as expired`,
  SCHEDULER_PURGED: (emails: number, mailboxes: number) =>
    `Purged ${emails} emails and ${mailboxes} expired mailboxes`,
  SCHEDULER_PURGE_ERROR: 'Failed to purge expired mailbox data',
} as const;
