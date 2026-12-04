import { admin } from 'better-auth/plugins'

export const authOptions = {
  emailAndPassword: { enabled: true, disableSignUp: true },
  plugins: [admin()],
}
