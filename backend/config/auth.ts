// FONSET usa JWT manual (jsonwebtoken) — no usa el guard de AdonisJS Auth
// Este archivo existe para satisfacer el auth_provider pero no configura guards
export default {
  default: 'jwt',
  guards: {},
}
