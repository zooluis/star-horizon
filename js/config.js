// ============================================================
// 星之地平线 · 网页版登录配置
//
// 身份后端 provider 取值：
//   "local"     本机离线演示：不发邮件、账号只存浏览器本地（明文，仅演示）。
//   "supabase"  Supabase Auth：原生邮箱验证码(OTP) + 邮箱密码，昵称存用户元数据。
//   "firebase"  Firebase Auth：邮箱密码 + 邮箱验证链接（未接入，预留）。
//
// 留空后端信息时：provider 保持 "local"，登录门面可离线演示。
// ============================================================
window.AUTH_CONFIG = {
  // 切换身份后端："local" | "supabase" | "firebase"
  provider: "local",

  // 站点对外访问域名（OAuth 回调 / 白名单用），Pages 上为 https://zooluis.github.io
  siteOrigin: "",

  // ---- Supabase（邮箱验证码 + 密码）----
  supabaseUrl: "",
  supabaseAnonKey: "",

  // ---- Firebase（预留）----
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: ""
  }
};
