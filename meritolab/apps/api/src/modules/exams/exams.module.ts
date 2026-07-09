import { Module } from '@nestjs/common';
import { ExamsResolver } from './exams.resolver';

@Module({ providers: [ExamsResolver] })
export class ExamsModule {}
