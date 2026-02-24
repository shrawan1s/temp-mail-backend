import {
  IsOptional,
  IsString,
  MaxLength,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateMailboxDto {
  @ApiPropertyOptional({
    description: 'Optional label for the mailbox',
    example: 'Shopping signups',
    maxLength: 50,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;
}

export class RefreshMailboxDto {
  @ApiPropertyOptional({
    description: 'Custom hours to extend expiry by. Defaults to plan expiry.',
    example: 24,
  })
  @IsOptional()
  extend_hours?: number;
}

export class DeliverEmailDto {
  @ApiProperty({
    description: 'Sender email address',
    example: 'noreply@example.com',
  })
  @IsString()
  from_address: string;

  @ApiPropertyOptional({
    description: 'Sender display name',
    example: 'Example App',
  })
  @IsOptional()
  @IsString()
  from_name?: string;

  @ApiProperty({
    description: 'Email subject',
    example: 'Your verification code',
  })
  @IsString()
  subject: string;

  @ApiProperty({
    description: 'Email body (HTML or text)',
    example: '<p>Your code is 123456</p>',
  })
  @IsString()
  body: string;

  @ApiPropertyOptional({ description: 'Raw email headers as JSON' })
  @IsOptional()
  headers?: Record<string, any>;
}

export class EmailQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Emails per page',
    example: 20,
    minimum: 1,
    maximum: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;
}
