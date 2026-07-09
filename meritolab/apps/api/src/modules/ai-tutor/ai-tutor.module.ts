import { Module } from '@nestjs/common';
import { AiTutorService } from './ai-tutor.service';
import { AiTutorResolver } from './ai-tutor.resolver';

@Module({
  providers: [AiTutorService, AiTutorResolver],
  exports: [AiTutorService],
})
export class AiTutorModule {}
