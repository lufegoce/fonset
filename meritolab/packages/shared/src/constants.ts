export const XP = {
  CORRECT_ANSWER: 10,
  INCORRECT_ANSWER: 2, // se premia el intento: el error con explicación también enseña
  EXAM_COMPLETED: 50,
  DAILY_PILL: 25,
  ACCEPTED_FORUM_REPLY: 40,
} as const;

export const STREAK_GRACE_HOURS = 4; // la racha se corta a las 04:00, no a medianoche

export const OFFLINE_PACK_MAX_QUESTIONS = 120;
