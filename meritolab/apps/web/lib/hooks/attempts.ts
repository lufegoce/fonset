'use client';

/**
 * Hooks del motor de intentos. useAiExplanationStream acumula los chunks de la
 * subscription aiExplanationStream (cache-miss del tutor IA).
 */
import { useCallback, useEffect, useState } from 'react';
import { gql, useMutation, useSubscription } from '@apollo/client';
import type { AnswerFeedback } from '@meritolab/shared';

const ANSWER_QUESTION = gql`
  mutation AnswerQuestion($attemptId: UUID!, $questionId: UUID!, $optionId: UUID!, $timeSpentMs: Int) {
    answerQuestion(attemptId: $attemptId, questionId: $questionId, optionId: $optionId, timeSpentMs: $timeSpentMs) {
      answer { id isCorrect }
      correctOptionId
      staticExplanation
      legalBasis
      aiExplanation { id content model }
      xpEarned
      unlockedAchievements { slug name icon }
    }
  }
`;

const AI_STREAM = gql`
  subscription AiExplanationStream($questionId: UUID!, $optionId: UUID!) {
    aiExplanationStream(questionId: $questionId, optionId: $optionId) {
      delta
      done
      explanationId
    }
  }
`;

export function useAnswerQuestion() {
  const [mutate] = useMutation(ANSWER_QUESTION);
  return useCallback(
    async (variables: {
      attemptId: string;
      questionId: string;
      optionId: string;
      timeSpentMs: number;
    }): Promise<AnswerFeedback> => {
      const { data } = await mutate({ variables });
      return data.answerQuestion;
    },
    [mutate],
  );
}

export function useAiExplanationStream(opts: {
  questionId: string;
  optionId: string | null;
  enabled: boolean;
}) {
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(false);

  useEffect(() => setText(''), [opts.questionId, opts.optionId]);

  useSubscription(AI_STREAM, {
    skip: !opts.enabled || !opts.optionId,
    variables: { questionId: opts.questionId, optionId: opts.optionId },
    onData: ({ data }) => {
      const chunk = data.data?.aiExplanationStream;
      if (!chunk) return;
      setStreaming(!chunk.done);
      if (chunk.delta) setText((prev) => prev + chunk.delta);
    },
  });

  return { text, streaming };
}
