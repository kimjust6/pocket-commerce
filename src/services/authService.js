import { pb } from './pbClient'

export const OAUTH_STORAGE_KEY = 'pb_oauth2_state'

export function getOAuth2RedirectUrl() {
  return `${window.location.origin}/api/oauth2-redirect`
}

export async function loginWithPassword(emailOrUsername, password) {
  return await pb.collection('users').authWithPassword(emailOrUsername, password)
}

export async function getOAuth2Provider(providerName = 'google') {
  const authMethods = await pb.collection('users').listAuthMethods()
  const providers = authMethods?.oauth2?.providers || authMethods?.authProviders || []
  const provider = providers.find((p) => p.name === providerName)
  if (!provider) {
    throw new Error(`OAuth2 provider "${providerName}" is not configured.`)
  }
  return provider
}

export async function startOAuth2Redirect(providerName = 'google', { redirectAfterLogin = '/account' } = {}) {
  const provider = await getOAuth2Provider(providerName)
  const redirectUrl = getOAuth2RedirectUrl()
  sessionStorage.setItem(
    OAUTH_STORAGE_KEY,
    JSON.stringify({
      provider: provider.name,
      codeVerifier: provider.codeVerifier,
      state: provider.state,
      redirect: redirectAfterLogin,
    })
  )
  window.location.assign(`${provider.authURL}${encodeURIComponent(redirectUrl)}`)
}

export async function loginWithOAuth2Code({ provider, code, codeVerifier, redirectUrl }) {
  return await pb.collection('users').authWithOAuth2Code(provider, code, codeVerifier, redirectUrl)
}

export async function loginWithOAuth2(provider = 'google', options = {}) {
  return await startOAuth2Redirect(provider, options)
}

export async function registerUser({ email, password, passwordConfirm, name, username }) {
  const cleanUsername = username || email.split('@')[0] + Math.floor(Math.random() * 1000)
  return await pb.collection('users').create({
    email,
    password,
    passwordConfirm,
    name: name || cleanUsername,
    username: cleanUsername,
  })
}

export async function updateUserRecord(userId, data) {
  return await pb.collection('users').update(userId, data)
}
