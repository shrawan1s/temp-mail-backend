import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MailService } from './mail.service';
import { PrismaService } from '../../prisma';
import { MailboxStatus } from '../../common/enums';
import { LOG_MESSAGES } from '../../common/constants';

/**
 * MailSchedulerService
 * Handles scheduled cleanup tasks for expired mailboxes and their emails.
 */
@Injectable()
export class MailSchedulerService {
  private readonly logger = new Logger(MailSchedulerService.name);

  constructor(
    private readonly mailService: MailService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Every 15 minutes: Mark expired mailboxes.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredMailboxes() {
    const count = await this.mailService.cleanupExpired();
    if (count > 0) {
      this.logger.log(LOG_MESSAGES.SCHEDULER_EXPIRED_CLEANUP(count));
    }
  }

  /**
   * Every hour: Purge emails from expired mailboxes (older than 24h after expiry).
   * This gives users a grace period to view emails even after expiry.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async purgeExpiredMailboxEmails() {
    try {
      const cutoff = new Date();
      cutoff.setHours(cutoff.getHours() - 24); // 24h grace period

      // Find expired mailboxes that expired more than 24h ago
      const expiredMailboxes = await this.prisma.tempMailbox.findMany({
        where: {
          status: MailboxStatus.EXPIRED,
          expiresAt: { lte: cutoff },
        },
        select: { id: true },
      });

      if (expiredMailboxes.length === 0) return;

      const mailboxIds = expiredMailboxes.map((m) => m.id);

      // Delete all emails for these mailboxes
      const deleteResult = await this.prisma.tempEmail.deleteMany({
        where: { mailboxId: { in: mailboxIds } },
      });

      // Delete the expired mailboxes themselves
      const mailboxDeleteResult = await this.prisma.tempMailbox.deleteMany({
        where: { id: { in: mailboxIds } },
      });

      if (deleteResult.count > 0 || mailboxDeleteResult.count > 0) {
        this.logger.log(
          LOG_MESSAGES.SCHEDULER_PURGED(deleteResult.count, mailboxDeleteResult.count),
        );
      }
    } catch (error) {
      this.logger.error(LOG_MESSAGES.SCHEDULER_PURGE_ERROR, error);
    }
  }
}
