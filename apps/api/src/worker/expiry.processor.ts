import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { HOLD_EXPIRY_QUEUE } from '../queue/queue.constants';
import { BookingService } from '../services/booking.service';

@Processor(HOLD_EXPIRY_QUEUE)
export class ExpiryProcessor extends WorkerHost {
  constructor(private readonly booking: BookingService) {
    super();
  }

  async process(job: Job<{ holdId: string }>): Promise<void> {
    if (job.name !== 'expire') {
      return;
    }
    await this.booking.expireHold(job.data.holdId);
  }
}
