import env from '#start/env'

export default {
  appKey: env.get('APP_KEY'),

  http: {
    generateRequestId: false,
    allowMethodSpoofing: false,
    useAsyncLocalStorage: false,
    trustProxy: (_addr: string) => false,
    qs: {
      parse: {},
      stringify: {},
    },
    cookie: {
      domain: '',
      path: '/',
      maxAge: '2h',
      httpOnly: true,
      secure: false,
      sameSite: 'lax' as const,
    },
  },
}
