import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { MailService } from './mail.service';
import { CurrentUser, ICurrentUser } from '../../common/decorators';
import { GenerateMailboxDto, RefreshMailboxDto, EmailQueryDto } from './dto';
import { PrismaService } from '../../prisma';

/**
 * Mail Controller
 * Handles temporary mailbox and email management endpoints.
 * All routes require JWT authentication.
 */
@ApiTags('Mail')
@ApiBearerAuth('JWT-auth')
@Controller('mail')
export class MailController {
  constructor(
    private readonly mailService: MailService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Get the user's current plan from the database
   */
  private async getUserPlan(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });
    return user?.plan || 'free';
  }

  // ─── MAILBOX ENDPOINTS ────────────────────────────────────────────

  @Post('generate')
  @ApiOperation({
    summary: 'Generate temporary mailbox',
    description:
      'Creates a new temporary email address. Subject to plan limits.',
  })
  @ApiResponse({ status: 201, description: 'Mailbox created successfully' })
  @ApiResponse({ status: 403, description: 'Mailbox limit reached' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async generateMailbox(
    @CurrentUser() user: ICurrentUser,
    @Body() data: GenerateMailboxDto,
  ) {
    const plan = await this.getUserPlan(user.userId);
    return this.mailService.generateMailbox(user.userId, plan, data.label);
  }

  @Get('mailboxes')
  @ApiOperation({
    summary: 'List mailboxes',
    description:
      'Returns all active temporary mailboxes for the authenticated user.',
  })
  @ApiResponse({ status: 200, description: 'Mailboxes fetched' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMailboxes(@CurrentUser() user: ICurrentUser) {
    return this.mailService.getMailboxes(user.userId);
  }

  @Get('mailboxes/:id')
  @ApiOperation({
    summary: 'Get mailbox details',
    description: 'Returns a single mailbox with email counts.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiResponse({ status: 200, description: 'Mailbox found' })
  @ApiResponse({ status: 404, description: 'Mailbox not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMailbox(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
  ) {
    return this.mailService.getMailbox(user.userId, mailboxId);
  }

  @Delete('mailboxes/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete mailbox',
    description: 'Deletes a mailbox and all associated emails.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiResponse({ status: 200, description: 'Mailbox deleted' })
  @ApiResponse({ status: 404, description: 'Mailbox not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteMailbox(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
  ) {
    return this.mailService.deleteMailbox(user.userId, mailboxId);
  }

  @Post('mailboxes/:id/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh mailbox expiry',
    description: 'Extends the mailbox expiration time based on user plan.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiResponse({ status: 200, description: 'Mailbox refreshed' })
  @ApiResponse({ status: 404, description: 'Mailbox not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async refreshMailbox(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
    @Body() data: RefreshMailboxDto,
  ) {
    const plan = await this.getUserPlan(user.userId);
    return this.mailService.refreshMailbox(
      user.userId,
      plan,
      mailboxId,
      data.extend_hours,
    );
  }

  // ─── EMAIL ENDPOINTS ──────────────────────────────────────────────

  @Get('mailboxes/:id/emails')
  @ApiOperation({
    summary: 'List emails in a mailbox',
    description:
      'Returns paginated emails for a mailbox. Does not include full body.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiResponse({ status: 200, description: 'Emails fetched' })
  @ApiResponse({ status: 404, description: 'Mailbox not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEmails(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
    @Query() query: EmailQueryDto,
  ) {
    return this.mailService.getEmails(
      user.userId,
      mailboxId,
      query.page || 1,
      query.limit || 20,
    );
  }

  @Get('mailboxes/:id/emails/:emailId')
  @ApiOperation({
    summary: 'Get email details',
    description:
      'Returns a single email with full body and attachments. Marks as read.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiParam({ name: 'emailId', description: 'Email ID' })
  @ApiResponse({ status: 200, description: 'Email found' })
  @ApiResponse({ status: 404, description: 'Email not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEmail(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
    @Param('emailId') emailId: string,
  ) {
    return this.mailService.getEmail(user.userId, mailboxId, emailId);
  }

  @Delete('mailboxes/:id/emails/:emailId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete email',
    description: 'Deletes a single email from a mailbox.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiParam({ name: 'emailId', description: 'Email ID' })
  @ApiResponse({ status: 200, description: 'Email deleted' })
  @ApiResponse({ status: 404, description: 'Email not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteEmail(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
    @Param('emailId') emailId: string,
  ) {
    return this.mailService.deleteEmail(user.userId, mailboxId, emailId);
  }

  @Delete('mailboxes/:id/emails')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete all emails',
    description: 'Deletes all emails in a mailbox.',
  })
  @ApiParam({ name: 'id', description: 'Mailbox ID' })
  @ApiResponse({ status: 200, description: 'All emails deleted' })
  @ApiResponse({ status: 404, description: 'Mailbox not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteAllEmails(
    @CurrentUser() user: ICurrentUser,
    @Param('id') mailboxId: string,
  ) {
    return this.mailService.deleteAllEmails(user.userId, mailboxId);
  }

  // ─── STATS ENDPOINT ───────────────────────────────────────────────

  @Get('stats')
  @ApiOperation({
    summary: 'Get inbox stats',
    description: 'Returns aggregated email counts across all active mailboxes.',
  })
  @ApiResponse({ status: 200, description: 'Stats fetched' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getInboxStats(@CurrentUser() user: ICurrentUser) {
    return this.mailService.getInboxStats(user.userId);
  }
}
