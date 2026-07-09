import { Module } from '@nestjs/common';
import { AnalyticsResolver } from './analytics.resolver';
import { PredictionService } from './prediction.service';

@Module({ providers: [AnalyticsResolver, PredictionService] })
export class AnalyticsModule {}
