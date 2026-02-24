import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  SMTPServer,
  SMTPServerSession,
  SMTPServerDataStream,
} from 'smtp-server';
import { simpleParser, ParsedMail } from 'mailparser';
import { MailService } from '../mail.service';
import { PrismaService } from '../../../prisma';
import { LOG_MESSAGES } from '../../../common/constants';
import { MailboxStatus } from '../../../common/enums';

/**
 * SmtpService
 * Self-hosted SMTP server that receives inbound emails for temporary mailboxes.
 * Uses the `smtp-server` package to listen on a configurable port,
 * parses incoming emails with `mailparser`, and stores them via MailService.
 */
@Injectable()
export class SmtpService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SmtpService.name);
  private server: SMTPServer | null = null;

  private readonly smtpEnabled: boolean;
  private readonly smtpPort: number;
  private readonly smtpHost: string;
  private readonly maxSize: number;
  private readonly banner: string;
  private readonly domain: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {
    this.smtpEnabled = this.config.get<boolean>('mail.smtp.enabled', false);
    this.smtpPort = this.config.get<number>('mail.smtp.port', 2525);
    this.smtpHost = this.config.get<string>('mail.smtp.host', '0.0.0.0');
    this.maxSize = this.config.get<number>('mail.smtp.maxSize', 10485760);
    this.banner = this.config.get<string>('mail.smtp.banner', 'TempMail SMTP');
    this.domain = this.config.get<string>('mail.domain', 'tempmail.pro');
  }

  async onModuleInit() {
    if (!this.smtpEnabled) {
      this.logger.warn(LOG_MESSAGES.SMTP_DISABLED);
      return;
    }

    this.server = new SMTPServer({
      // Accept all connections — no authentication required for receiving
      authOptional: true,
      disabledCommands: ['AUTH'],

      // Server identity
      banner: this.banner,
      size: this.maxSize,

      // Validate recipient — only accept emails for our domain
      onRcptTo: (address, session, callback) => {
        this.validateRecipient(address.address)
          .then((valid) => {
            if (valid) {
              callback();
            } else {
              callback(new Error(`Mailbox not found: ${address.address}`));
            }
          })
          .catch(() => callback(new Error('Internal server error')));
      },

      // Process incoming email data
      onData: (stream, session, callback) => {
        this.handleIncomingEmail(stream, session)
          .then(() => callback())
          .catch((err) => {
            this.logger.error(LOG_MESSAGES.SMTP_PARSE_ERROR, err);
            callback(new Error('Failed to process email'));
          });
      },

      // Log connections
      onConnect: (session, callback) => {
        this.logger.debug(LOG_MESSAGES.SMTP_CONNECTION(session.remoteAddress));
        callback();
      },
    });

    try {
      await new Promise<void>((resolve, reject) => {
        this.server!.listen(this.smtpPort, this.smtpHost, () => {
          this.logger.log(LOG_MESSAGES.SMTP_STARTED(this.smtpPort));
          resolve();
        });

        this.server!.on('error', (err) => {
          this.logger.error(LOG_MESSAGES.SMTP_START_ERROR, err);
          reject(err);
        });
      });
    } catch (error) {
      this.logger.error(LOG_MESSAGES.SMTP_START_ERROR, error);
    }
  }

  onModuleDestroy() {
    if (this.server) {
      this.server.close(() => {
        this.logger.log(LOG_MESSAGES.SMTP_STOPPED);
      });
    }
  }

  /**
   * Check if the recipient address belongs to an active mailbox.
   */
  private async validateRecipient(address: string): Promise<boolean> {
    const mailbox = await this.prisma.tempMailbox.findFirst({
      where: {
        address: address.toLowerCase(),
        status: MailboxStatus.ACTIVE,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!mailbox) {
      this.logger.debug(LOG_MESSAGES.SMTP_RECIPIENT_NOT_FOUND(address));
      return false;
    }

    return true;
  }

  /**
   * Parse the incoming SMTP data stream and deliver the email.
   */
  private async handleIncomingEmail(
    stream: SMTPServerDataStream,
    session: SMTPServerSession,
  ): Promise<void> {
    // Parse the raw email with mailparser
    const parsed: ParsedMail = await simpleParser(stream);

    // Extract recipients from the session envelope
    const recipients = session.envelope.rcptTo.map((r) =>
      r.address.toLowerCase(),
    );
    const mailFrom = session.envelope.mailFrom as { address: string } | false;
    const senderAddress = mailFrom ? mailFrom.address : '';

    this.logger.log(
      LOG_MESSAGES.SMTP_EMAIL_RECEIVED(senderAddress, recipients.join(', ')),
    );

    // Deliver to each recipient mailbox
    for (const recipientAddress of recipients) {
      try {
        await this.mailService.deliverEmail(recipientAddress, {
          fromAddress: senderAddress,
          fromName: parsed.from?.text || null,
          subject: parsed.subject || '(No Subject)',
          body: parsed.html || parsed.textAsHtml || parsed.text || '',
          preview: this.generatePreview(parsed.text || ''),
          headers: this.extractHeaders(parsed),
          attachments: (parsed.attachments || []).map((att) => ({
            filename: att.filename || 'attachment',
            mimeType: att.contentType || 'application/octet-stream',
            size: att.size,
            content: att.content,
          })),
        });
      } catch (error) {
        this.logger.error(LOG_MESSAGES.SMTP_DELIVERY_FAILED(recipientAddress), error);
      }
    }
  }

  /**
   * Generate a text preview (first 200 chars of the body).
   */
  private generatePreview(text: string): string {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    return cleaned.length > 200 ? cleaned.substring(0, 200) + '...' : cleaned;
  }

  /**
   * Extract important headers as a plain object.
   */
  private extractHeaders(parsed: ParsedMail): Record<string, string> | null {
    if (!parsed.headers) return null;

    const headers: Record<string, string> = {};
    const keepHeaders = [
      'message-id',
      'date',
      'reply-to',
      'content-type',
      'x-mailer',
      'dkim-signature',
    ];

    for (const key of keepHeaders) {
      const value = parsed.headers.get(key);
      if (value) {
        headers[key] =
          typeof value === 'string' ? value : JSON.stringify(value);
      }
    }

    return Object.keys(headers).length > 0 ? headers : null;
  }
}
