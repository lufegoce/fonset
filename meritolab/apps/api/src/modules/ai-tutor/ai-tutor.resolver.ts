import { Args, Resolver, Subscription } from '@nestjs/graphql';
import { PubSub } from 'graphql-subscriptions';

@Resolver()
export class AiTutorResolver {
  constructor(private readonly pubsub: PubSub) {}

  /** Streaming de tokens del tutor IA (ver AiTutorService.generateAndStream). */
  @Subscription('aiExplanationStream')
  aiExplanationStream(
    @Args('questionId') questionId: string,
    @Args('optionId') optionId: string,
  ) {
    return this.pubsub.asyncIterableIterator(
      `aiExplanationStream:${questionId}:${optionId}`,
    );
  }
}
