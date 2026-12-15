import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { WAITLIST_OFFER_QUEUE } from '../queue/queue.constants';
import { BookingService } from '../services/booking.service';

type WaitlistJob = {
  eventId: string;
  section: string;
  releasedSeatIds: string[];
};

@Processor(WAITLIST_OFFER_QUEUE)
export class WaitlistProcessor extends WorkerHost {
  constructor(private readonly booking: BookingService) {
    super();
  }

  async process(job: Job<WaitlistJob>): Promise<void> {
    await this.booking.processWaitlistOffers(
      job.data.eventId,
      job.data.section,
      job.data.releasedSeatIds,
    );
  }
}
