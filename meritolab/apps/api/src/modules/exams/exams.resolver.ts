import { Args, Query, Resolver } from '@nestjs/graphql';
import { Db } from '../../common/db';

@Resolver('Exam')
export class ExamsResolver {
  constructor(private readonly db: Db) {}

  @Query('exams')
  exams(
    @Args('convocatoriaId') convocatoriaId?: string,
    @Args('mode') mode?: string,
    @Args('premiumOnly') premiumOnly?: boolean,
  ) {
    return this.db.kysely
      .selectFrom('exams')
      .selectAll()
      .where('is_published', '=', true)
      .$if(!!convocatoriaId, (q) => q.where('convocatoria_id', '=', convocatoriaId!))
      .$if(!!mode, (q) => q.where('mode', '=', mode!))
      .$if(premiumOnly === true, (q) => q.where('is_premium', '=', true))
      .execute();
  }

  @Query('exam')
  exam(@Args('slug') slug: string) {
    return this.db.kysely
      .selectFrom('exams')
      .selectAll()
      .where('slug', '=', slug)
      .where('is_published', '=', true)
      .executeTakeFirst();
  }
}
