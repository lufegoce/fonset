import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard, CurrentUser, AuthUser } from '../../common/guards/gql-auth.guard';
import { PredictionService } from './prediction.service';

@Resolver()
@UseGuards(GqlAuthGuard)
export class AnalyticsResolver {
  constructor(private readonly predictions: PredictionService) {}

  @Query('myPrediction')
  myPrediction(@CurrentUser() user: AuthUser, @Args('convocatoriaId') convocatoriaId: string) {
    return this.predictions.latestOrCompute(user.id, convocatoriaId);
  }
}
