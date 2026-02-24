import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '../../prisma';
import { RedisModule } from '../../redis';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { SmtpService } from './smtp';
import { MailSchedulerService } from './mail-scheduler.service';

@Module({
  imports: [PrismaModule, RedisModule, ScheduleModule.forRoot()],
  controllers: [MailController],
  providers: [MailService, SmtpService, MailSchedulerService],
  exports: [MailService],
})
export class MailModule {}
