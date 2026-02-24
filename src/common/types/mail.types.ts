export interface IMailboxData {
  id: string;
  address: string;
  domain: string;
  label: string | null;
  status: string;
  emailCount: number;
  unreadCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface ITempEmailData {
  id: string;
  mailboxId: string;
  fromAddress: string;
  fromName: string | null;
  subject: string;
  preview: string;
  body: string;
  headers: Record<string, any> | null;
  isRead: boolean;
  isSpam: boolean;
  spamScore: number | null;
  intent: string;
  labels: string[];
  summary: string | null;
  receivedAt: string;
  attachments: IEmailAttachmentData[];
}

export interface IEmailAttachmentData {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface IMailboxListData {
  mailboxes: IMailboxData[];
  total: number;
}

export interface IInboxData {
  emails: ITempEmailData[];
  total: number;
  unread: number;
}

export interface IPlanLimits {
  maxMailboxes: number;
  maxEmails: number;
  expiryHours: number;
}
