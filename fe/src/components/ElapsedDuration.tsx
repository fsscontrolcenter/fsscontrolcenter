import { useEffect, useState } from 'react'

type ElapsedDurationProps = {
  startedAt: number
  active: boolean
}

export default function ElapsedDuration({ startedAt, active }: ElapsedDurationProps) {
  const [now, setNow] = useState(startedAt)

  useEffect(() => {
    if (!active) return
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [active, startedAt])

  const seconds = Math.max(0, (now - startedAt) / 1000)
  if (seconds < 60) return <>{seconds.toFixed(1)} detik</>
  const minutes = Math.floor(seconds / 60)
  const remaining = Math.round(seconds % 60)
  return <>{minutes} menit {remaining} detik</>
}
