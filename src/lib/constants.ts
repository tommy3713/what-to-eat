/** Email OTP 驗證碼位數（Supabase Auth → Email OTP Length 須設為相同值） */
export const OTP_LENGTH = 6

/** 重新寄送驗證碼前的等待秒數（對應 Supabase 預設的寄信頻率限制） */
export const OTP_RESEND_SECONDS = 60

/** 到期前幾天內算「即將到期」（含當天，SPEC §5.2） */
export const EXPIRY_WARN_DAYS = 3

/** 首頁「快過期」清單顯示幾項（SPEC §8） */
export const HOME_EXPIRING_LIMIT = 5

/** 所有日期計算使用的時區 */
export const APP_TIME_ZONE = 'Asia/Taipei'
