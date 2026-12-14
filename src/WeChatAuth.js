// 微信授权登录
// 默认演示模式：本地/普通浏览器可直接完成授权并跑通整个游戏。
// 生产接入：填入公众号或开放平台的 AppID 与已备案的授权回调域名，
// 微信内置浏览器会自动跳转 OAuth2 网页授权，再由后端用 code 换取用户信息。

const STORAGE_KEY = 'cubelab.wechat.session'

const WECHAT_CONFIG = {
  appId: '',
  redirectUri: '' // 例如 https://your.domain/cubelab/
}

const DEMO_USER = { name: '魔方练习者', avatar: '' }

export function isWeChatBrowser() {
  return /MicroMessenger/i.test(navigator.userAgent || '')
}

export function oauthEnabled() {
  return !!(WECHAT_CONFIG.appId && WECHAT_CONFIG.redirectUri)
}

function buildOAuthUrl() {
  const u = new URL('https://open.weixin.qq.com/connect/oauth2/authorize')
  u.searchParams.set('appid', WECHAT_CONFIG.appId)
  u.searchParams.set('redirect_uri', WECHAT_CONFIG.redirectUri)
  u.searchParams.set('response_type', 'code')
  u.searchParams.set('scope', 'snsapi_userinfo')
  u.searchParams.set('state', 'cubelab')
  return u.toString() + '#wechat_redirect'
}

function readSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    return s && s.name ? s : null
  } catch {
    return null
  }
}

function saveSession(s) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

// F# 侧使用字符串接口，避免跨语言对象解构
export function getSessionName() {
  const s = readSession()
  return s ? s.name : ''
}

export function getSessionAvatar() {
  const s = readSession()
  return s ? (s.avatar || '') : ''
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY)
}

export function authMode() {
  return oauthEnabled() && isWeChatBrowser() ? 'oauth' : 'demo'
}

// 点击「允许」后调用。onDone 为回调，参数会被 F# 侧忽略（会话从 getSessionName 读回）
export function authorize(onDone) {
  const code = new URLSearchParams(location.search).get('code')

  // 微信授权回调带 code：交由后端换取 openid / 昵称 / 头像
  if (code && oauthEnabled()) {
    fetch('/api/wechat/userinfo?code=' + encodeURIComponent(code))
      .then((r) => r.json())
      .then((u) => {
        const s = { name: u.nickname || DEMO_USER.name, avatar: u.headimgurl || '' }
        saveSession(s)
        onDone(s)
      })
      .catch(() => {
        const s = { ...DEMO_USER }
        saveSession(s)
        onDone(s)
      })
    return
  }

  // 微信内且已配置：跳转官方网页授权
  if (oauthEnabled() && isWeChatBrowser()) {
    location.href = buildOAuthUrl()
    return
  }

  // 演示授权：模拟微信返回昵称头像，延时一小段让授权弹窗有反馈
  const s = { ...DEMO_USER }
  saveSession(s)
  setTimeout(() => onDone(s), 240)
}
