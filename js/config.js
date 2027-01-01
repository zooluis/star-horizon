// ============================================================
// 星之地平线 · 网页版登录配置
//
// 身份后端 provider 取值：
//   "local"     本机离线演示：不发邮件、账号只存浏览器本地（明文，仅演示）。
//   "supabase"  Supabase Auth：原生邮箱验证码(OTP) + 邮箱密码，昵称存用户元数据。
//
// 激活 Supabase 步骤：
//   1. 在 Supabase 建项目；
//   2. 把下面 supabaseUrl、supabaseAnonKey 填上（anon Key 可公开，前端用）；
//   3. provider 改为 "supabase"。
// 留空时自动回退到 "local" 本地离线演示。
// ============================================================
window.AUTH_CONFIG = {
  // 切换身份后端："local" | "supabase"
  provider: "local",

  // 站点对外访问域名（回调 / 白名单用），Pages 上为 https://zooluis.github.io
  siteOrigin: "",

  // ---- Supabase（邮箱验证码 + 密码）----
  supabaseUrl: "",
  supabaseAnonKey: ""
};
