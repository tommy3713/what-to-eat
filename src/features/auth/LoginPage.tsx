import { useState } from 'react'
import { EmailStep } from './EmailStep'
import { OtpStep } from './OtpStep'

/** /login：輸入 email → 輸入 6 位數驗證碼 */
export function LoginPage() {
  const [email, setEmail] = useState<string | null>(null)
  const [sentAt, setSentAt] = useState(0)

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),40px)] pt-safe-top">
      {email === null ? (
        <EmailStep
          onSent={(sentEmail) => {
            setEmail(sentEmail)
            setSentAt(Date.now())
          }}
        />
      ) : (
        <OtpStep
          email={email}
          sentAt={sentAt}
          onResent={() => setSentAt(Date.now())}
          onChangeEmail={() => setEmail(null)}
        />
      )}
    </main>
  )
}
