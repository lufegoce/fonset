import { Module } from '@nestjs/common';
import { AttemptsResolver } from './attempts.resolver';
import { AttemptsService } from './attempts.service';
import { AiTutorModule } from '../ai-tutor/ai-tutor.module';

@Module({
  imports: [AiTutorModule],
  providers: [AttemptsResolver, AttemptsService],
})
export class AttemptsModule {}
