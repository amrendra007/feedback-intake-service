import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import {
  SubmitFeedbackSchema,
  type FeedbackRecord,
} from '@feedback/contracts';
import { FeedbackService } from './feedback.service';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  async submit(@Body() body: unknown): Promise<FeedbackRecord> {
    const input = SubmitFeedbackSchema.safeParse(body);

    if (!input.success) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_FEEDBACK_INPUT',
        message: 'Provide valid feedback text between 1 and 2,000 characters.',
      });
    }

    return this.feedbackService.submit(input.data.text);
  }

  @Get()
  list(): FeedbackRecord[] {
    return this.feedbackService.list();
  }

  @Get(':id')
  getById(@Param('id') id: string): FeedbackRecord {
    return this.feedbackService.getById(id);
  }
}
