import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';

import { AttemptsModule } from './modules/attempts/attempts.module';
import { ExamsModule } from './modules/exams/exams.module';
import { AiTutorModule } from './modules/ai-tutor/ai-tutor.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      // Schema-first: el SDL es la fuente de verdad (src/graphql/schema.graphql)
      typePaths: [join(process.cwd(), 'src/graphql/*.graphql')],
      subscriptions: { 'graphql-ws': true },
      context: ({ req, connectionParams }) => ({ req, connectionParams }),
      playground: process.env.NODE_ENV !== 'production',
    }),
    ExamsModule,
    AttemptsModule,
    AiTutorModule,
    PaymentsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
