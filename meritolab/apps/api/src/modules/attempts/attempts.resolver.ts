import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard, CurrentUser, AuthUser } from '../../common/guards/gql-auth.guard';
import { AttemptsService } from './attempts.service';

@Resolver('Attempt')
@UseGuards(GqlAuthGuard)
export class AttemptsResolver {
  constructor(private readonly attempts: AttemptsService) {}

  @Query('attempt')
  attempt(@CurrentUser() user: AuthUser, @Args('id') id: string) {
    return this.attempts.findOwned(user.id, id);
  }

  @Mutation('startAttempt')
  startAttempt(@CurrentUser() user: AuthUser, @Args('examId') examId: string) {
    return this.attempts.start(user.id, examId);
  }

  @Mutation('answerQuestion')
  answerQuestion(
    @CurrentUser() user: AuthUser,
    @Args('attemptId') attemptId: string,
    @Args('questionId') questionId: string,
    @Args('optionId') optionId: string,
    @Args('timeSpentMs') timeSpentMs?: number,
  ) {
    return this.attempts.answer(user.id, { attemptId, questionId, optionId, timeSpentMs });
  }

  @Mutation('submitAttempt')
  submitAttempt(@CurrentUser() user: AuthUser, @Args('attemptId') attemptId: string) {
    return this.attempts.submit(user.id, attemptId);
  }
}
