import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from '../api/schema'
import { readEnv } from './env'
import { supabase } from './supabase'

export const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }
    return request
  },
}

export const api = createClient<paths>({ baseUrl: readEnv('VITE_API_URL') })

api.use(authMiddleware)
