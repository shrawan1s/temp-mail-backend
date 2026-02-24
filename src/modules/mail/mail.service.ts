import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { RedisService } from '../../redis';
import {
  LOG_MESSAGES,
  MAIL_MESSAGES,
  REDIS_PREFIXES,
} from '../../common/constants';
import { MailboxStatus } from '../../common/enums';
import {
  IMailboxData,
  IMailboxListData,
  IPlanLimits,
} from '../../common/types';
import { randomBytes } from 'crypto';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly domain: string;
  private readonly limits: Record<string, IPlanLimits>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    this.domain = this.config.get<string>('mail.domain', 'tempmail.pro');
    this.limits = this.config.get('mail.limits') ?? {
      free: { maxMailboxes: 1, maxEmails: 10, expiryHours: 24 },
      pro: { maxMailboxes: 10, maxEmails: 50, expiryHours: 168 },
      business: { maxMailboxes: -1, maxEmails: -1, expiryHours: 720 },
    };
  }

  /**
   * Get plan limits for a user's plan
   */
  private getPlanLimits(plan: string): IPlanLimits {
    return (
      this.limits[plan] ??
      this.limits['free'] ?? { maxMailboxes: 1, maxEmails: 10, expiryHours: 24 }
    );
  }

  /**
   * Generate a random email address
   */
  private generateAddress(): string {
    const prefix = randomBytes(6).toString('hex'); // 12-char random hex
    return `${prefix}@${this.domain}`;
  }

  /**
   * Map a Prisma mailbox record to the response DTO
   */
  private mapMailbox(
    mailbox: {
      id: string;
      address: string;
      domain: string;
      label: string | null;
      status: string;
      expiresAt: Date;
      createdAt: Date;
    },
    emailCount: number = 0,
    unreadCount: number = 0,
  ): IMailboxData {
    return {
      id: mailbox.id,
      address: mailbox.address,
      domain: mailbox.domain,
      label: mailbox.label,
      status: mailbox.status,
      emailCount,
      unreadCount,
      expiresAt: mailbox.expiresAt.toISOString(),
      createdAt: mailbox.createdAt.toISOString(),
    };
  }

  /**
   * Generate a new temporary mailbox
   */
  async generateMailbox(userId: string, userPlan: string, label?: string) {
    try {
      const limits = this.getPlanLimits(userPlan);

      // Check mailbox limit (skip if unlimited = -1)
      if (limits.maxMailboxes !== -1) {
        const activeCount = await this.prisma.tempMailbox.count({
          where: { userId, status: MailboxStatus.ACTIVE },
        });

        if (activeCount >= limits.maxMailboxes) {
          return {
            success: false,
            message: MAIL_MESSAGES.MAILBOX_LIMIT_REACHED,
          };
        }
      }

      // Generate unique address
      let address: string;
      let exists = true;
      do {
        address = this.generateAddress();
        const found = await this.prisma.tempMailbox.findUnique({
          where: { address },
        });
        exists = !!found;
      } while (exists);

      // Calculate expiry
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + limits.expiryHours);

      // Create mailbox
      const mailbox = await this.prisma.tempMailbox.create({
        data: {
          userId,
          address,
          domain: this.domain,
          label: label || null,
          status: MailboxStatus.ACTIVE,
          expiresAt,
        },
      });

      this.logger.log(LOG_MESSAGES.MAILBOX_CREATED(address, userId));

      return {
        success: true,
        message: MAIL_MESSAGES.MAILBOX_CREATED,
        data: this.mapMailbox(mailbox),
      };
    } catch (error) {
      this.logger.error(LOG_MESSAGES.MAIL_CREATE_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.MAILBOX_CREATION_FAILED,
      };
    }
  }

  /**
   * Get all mailboxes for a user
   */
  async getMailboxes(userId: string) {
    try {
      const mailboxes = await this.prisma.tempMailbox.findMany({
        where: { userId, status: MailboxStatus.ACTIVE },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { emails: true },
          },
        },
      });

      // Get unread counts for each mailbox
      const mailboxData: IMailboxData[] = await Promise.all(
        mailboxes.map(async (mb) => {
          const unreadCount = await this.prisma.tempEmail.count({
            where: { mailboxId: mb.id, isRead: false },
          });
          return this.mapMailbox(mb, mb._count.emails, unreadCount);
        }),
      );

      return {
        success: true,
        message: MAIL_MESSAGES.MAILBOXES_FETCHED,
        data: {
          mailboxes: mailboxData,
          total: mailboxData.length,
        } as IMailboxListData,
      };
    } catch (error) {
      this.logger.error(LOG_MESSAGES.MAIL_LIST_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.MAILBOXES_FETCH_FAILED,
      };
    }
  }

  /**
   * Get a single mailbox by ID
   */
  async getMailbox(userId: string, mailboxId: string) {
    try {
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
        include: {
          _count: {
            select: { emails: true },
          },
        },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      const unreadCount = await this.prisma.tempEmail.count({
        where: { mailboxId: mailbox.id, isRead: false },
      });

      return {
        success: true,
        message: MAIL_MESSAGES.MAILBOX_FOUND,
        data: this.mapMailbox(mailbox, mailbox._count.emails, unreadCount),
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_GET_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.MAILBOX_NOT_FOUND,
      };
    }
  }

  /**
   * Delete a mailbox and all its emails (cascade)
   */
  async deleteMailbox(userId: string, mailboxId: string) {
    try {
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      await this.prisma.tempMailbox.delete({
        where: { id: mailboxId },
      });

      // Invalidate Redis cache
      const client = this.redis.getClient();
      await client.del(`${REDIS_PREFIXES.MAILBOX}${mailbox.address}`);
      await client.del(`${REDIS_PREFIXES.MAIL_INBOX}${mailboxId}`);

      this.logger.log(LOG_MESSAGES.MAILBOX_DELETED(mailboxId));

      return {
        success: true,
        message: MAIL_MESSAGES.MAILBOX_DELETED,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_DELETE_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.MAILBOX_DELETE_FAILED,
      };
    }
  }

  /**
   * Refresh (extend) mailbox expiry
   */
  async refreshMailbox(
    userId: string,
    userPlan: string,
    mailboxId: string,
    extendHours?: number,
  ) {
    try {
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      const limits = this.getPlanLimits(userPlan);
      const hours = extendHours || limits.expiryHours;

      // Extend from now, not from current expiry
      const newExpiry = new Date();
      newExpiry.setHours(newExpiry.getHours() + hours);

      const updated = await this.prisma.tempMailbox.update({
        where: { id: mailboxId },
        data: {
          expiresAt: newExpiry,
          status: MailboxStatus.ACTIVE,
        },
      });

      this.logger.log(LOG_MESSAGES.MAILBOX_REFRESHED(mailboxId));

      return {
        success: true,
        message: MAIL_MESSAGES.MAILBOX_REFRESHED,
        data: this.mapMailbox(updated),
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_REFRESH_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.MAILBOX_REFRESH_FAILED,
      };
    }
  }

  /**
   * Cleanup expired mailboxes (cron-ready)
   */
  async cleanupExpired(): Promise<number> {
    try {
      const result = await this.prisma.tempMailbox.updateMany({
        where: {
          status: MailboxStatus.ACTIVE,
          expiresAt: { lte: new Date() },
        },
        data: { status: MailboxStatus.EXPIRED },
      });

      if (result.count > 0) {
        this.logger.log(LOG_MESSAGES.MAILBOX_EXPIRED_CLEANUP(result.count));
      }

      return result.count;
    } catch (error) {
      this.logger.error(LOG_MESSAGES.MAIL_CLEANUP_ERROR, error);
      return 0;
    }
  }

  // ─── EMAIL OPERATIONS ─────────────────────────────────────────────

  /**
   * Deliver an inbound email to a mailbox.
   * Called by SmtpService when a new email arrives.
   * @param recipientAddress - The temp email address (e.g., abc123@tempmail.pro)
   * @param payload - Parsed email data from mailparser
   * @throws NotFoundException if mailbox doesn't exist or is expired
   */
  async deliverEmail(
    recipientAddress: string,
    payload: {
      fromAddress: string;
      fromName: string | null;
      subject: string;
      body: string;
      preview: string;
      headers: Record<string, string> | null;
      attachments: {
        filename: string;
        mimeType: string;
        size: number;
        content: Buffer;
      }[];
    },
  ) {
    // Find the active mailbox for this address
    const mailbox = await this.prisma.tempMailbox.findFirst({
      where: {
        address: recipientAddress.toLowerCase(),
        status: MailboxStatus.ACTIVE,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });

    if (!mailbox) {
      this.logger.warn(LOG_MESSAGES.SMTP_RECIPIENT_NOT_FOUND(recipientAddress));
      throw new NotFoundException(MAIL_MESSAGES.EMAIL_ADDRESS_NOT_FOUND);
    }

    // Check email count limit
    const user = await this.prisma.user.findUnique({
      where: { id: mailbox.userId },
      select: { plan: true },
    });

    const limits = this.getPlanLimits(user?.plan || 'free');
    if (limits.maxEmails !== -1) {
      const emailCount = await this.prisma.tempEmail.count({
        where: { mailboxId: mailbox.id },
      });
      if (emailCount >= limits.maxEmails) {
        this.logger.warn(MAIL_MESSAGES.EMAIL_LIMIT_REACHED);
        return; // Silently drop — don't reject to avoid bounce-back spam
      }
    }

    // Store the email
    const email = await this.prisma.tempEmail.create({
      data: {
        mailboxId: mailbox.id,
        fromAddress: payload.fromAddress,
        fromName: payload.fromName,
        subject: payload.subject,
        body: payload.body,
        preview: payload.preview,
        headers: payload.headers || undefined,
        attachments: {
          create: payload.attachments.map((att) => ({
            filename: att.filename,
            mimeType: att.mimeType,
            size: att.size,
            storageKey: `inline:${mailbox.id}:${Date.now()}:${att.filename}`,
          })),
        },
      },
    });

    // Invalidate Redis cache
    const client = this.redis.getClient();
    await client.del(`${REDIS_PREFIXES.MAIL_INBOX}${mailbox.id}`);
    await client.del(`${REDIS_PREFIXES.MAIL_STATS}${mailbox.userId}`);

    this.logger.log(LOG_MESSAGES.SMTP_EMAIL_STORED(email.id, mailbox.id));
  }

  /**
   * Get paginated emails for a mailbox.
   * Returns emails without the full body (for list view).
   */
  async getEmails(
    userId: string,
    mailboxId: string,
    page: number = 1,
    limit: number = 20,
  ) {
    try {
      // Verify mailbox ownership
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      const skip = (page - 1) * limit;

      const [emails, total, unread] = await Promise.all([
        this.prisma.tempEmail.findMany({
          where: { mailboxId },
          orderBy: { receivedAt: 'desc' },
          skip,
          take: limit,
          select: {
            id: true,
            fromAddress: true,
            fromName: true,
            subject: true,
            preview: true,
            isRead: true,
            isSpam: true,
            intent: true,
            labels: true,
            receivedAt: true,
            attachments: {
              select: {
                id: true,
                filename: true,
                mimeType: true,
                size: true,
              },
            },
          },
        }),
        this.prisma.tempEmail.count({ where: { mailboxId } }),
        this.prisma.tempEmail.count({
          where: { mailboxId, isRead: false },
        }),
      ]);

      return {
        success: true,
        message: MAIL_MESSAGES.INBOX_FETCHED,
        data: {
          emails: emails.map((e) => ({
            ...e,
            receivedAt: e.receivedAt.toISOString(),
          })),
          total,
          unread,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_INBOX_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.INBOX_FETCH_FAILED,
      };
    }
  }

  /**
   * Get a single email with full body. Marks as read.
   */
  async getEmail(userId: string, mailboxId: string, emailId: string) {
    try {
      // Verify mailbox ownership
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      const email = await this.prisma.tempEmail.findFirst({
        where: { id: emailId, mailboxId },
        include: {
          attachments: {
            select: {
              id: true,
              filename: true,
              mimeType: true,
              size: true,
            },
          },
        },
      });

      if (!email) {
        throw new NotFoundException(MAIL_MESSAGES.EMAIL_NOT_FOUND);
      }

      // Mark as read if unread
      if (!email.isRead) {
        await this.prisma.tempEmail.update({
          where: { id: emailId },
          data: { isRead: true },
        });

        // Invalidate stats cache
        const client = this.redis.getClient();
        await client.del(`${REDIS_PREFIXES.MAIL_STATS}${userId}`);
      }

      return {
        success: true,
        message: MAIL_MESSAGES.EMAIL_FOUND,
        data: {
          id: email.id,
          mailboxId: email.mailboxId,
          fromAddress: email.fromAddress,
          fromName: email.fromName,
          subject: email.subject,
          preview: email.preview,
          body: email.body,
          headers: email.headers,
          isRead: true,
          isSpam: email.isSpam,
          spamScore: email.spamScore,
          intent: email.intent,
          labels: email.labels,
          summary: email.summary,
          receivedAt: email.receivedAt.toISOString(),
          attachments: email.attachments,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_EMAIL_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.EMAIL_NOT_FOUND,
      };
    }
  }

  /**
   * Delete a single email.
   */
  async deleteEmail(userId: string, mailboxId: string, emailId: string) {
    try {
      // Verify mailbox ownership
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      const email = await this.prisma.tempEmail.findFirst({
        where: { id: emailId, mailboxId },
      });

      if (!email) {
        throw new NotFoundException(MAIL_MESSAGES.EMAIL_NOT_FOUND);
      }

      await this.prisma.tempEmail.delete({
        where: { id: emailId },
      });

      // Invalidate caches
      const client = this.redis.getClient();
      await client.del(`${REDIS_PREFIXES.MAIL_INBOX}${mailboxId}`);
      await client.del(`${REDIS_PREFIXES.MAIL_STATS}${userId}`);

      return {
        success: true,
        message: MAIL_MESSAGES.EMAIL_DELETED,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_EMAIL_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.EMAIL_DELETE_FAILED,
      };
    }
  }

  /**
   * Delete all emails in a mailbox.
   */
  async deleteAllEmails(userId: string, mailboxId: string) {
    try {
      // Verify mailbox ownership
      const mailbox = await this.prisma.tempMailbox.findFirst({
        where: { id: mailboxId, userId },
      });

      if (!mailbox) {
        throw new NotFoundException(MAIL_MESSAGES.MAILBOX_NOT_FOUND);
      }

      await this.prisma.tempEmail.deleteMany({
        where: { mailboxId },
      });

      // Invalidate caches
      const client = this.redis.getClient();
      await client.del(`${REDIS_PREFIXES.MAIL_INBOX}${mailboxId}`);
      await client.del(`${REDIS_PREFIXES.MAIL_STATS}${userId}`);

      return {
        success: true,
        message: MAIL_MESSAGES.INBOX_CLEARED,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(LOG_MESSAGES.MAIL_EMAIL_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.INBOX_CLEAR_FAILED,
      };
    }
  }

  /**
   * Get aggregated inbox stats across all mailboxes for a user.
   */
  async getInboxStats(userId: string) {
    try {
      const mailboxes = await this.prisma.tempMailbox.findMany({
        where: { userId, status: MailboxStatus.ACTIVE },
        select: { id: true },
      });

      const mailboxIds = mailboxes.map((m) => m.id);

      const [total, unread] = await Promise.all([
        this.prisma.tempEmail.count({
          where: { mailboxId: { in: mailboxIds } },
        }),
        this.prisma.tempEmail.count({
          where: { mailboxId: { in: mailboxIds }, isRead: false },
        }),
      ]);

      return {
        success: true,
        message: MAIL_MESSAGES.STATS_FETCHED,
        data: {
          totalMailboxes: mailboxes.length,
          totalEmails: total,
          unreadEmails: unread,
        },
      };
    } catch (error) {
      this.logger.error(LOG_MESSAGES.MAIL_INBOX_ERROR, error);
      return {
        success: false,
        message: MAIL_MESSAGES.STATS_FETCH_FAILED,
      };
    }
  }
}
