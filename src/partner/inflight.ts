/* Large selections are processed "in the background". This tracks which claims are being
   processed so the same decision cannot be submitted twice. */
import { commit } from '../lib/store'
import { review, DECISION_NAMES, type Decision, type Outcome, type User } from '../data/partner'
import { toast } from '../ui/kit'

export const LARGE_SELECTION = 5
export const processing = new Set<string>()

type Job = { user: User; nos: string[]; decision: Decision; reason: string }

export function submitDecision(job: Job, onProgress: (done: number) => void, onFinish: (o: Outcome, watched: boolean) => void) {
  const watchers = { open: true }
  if (job.nos.some(n => processing.has(n))) return watchers
  job.nos.forEach(n => processing.add(n))
  commit()
  const large = job.nos.length > LARGE_SELECTION
  let done = 0
  const timer = setInterval(() => {
    done = large ? done + 1 : job.nos.length
    onProgress(done)
    if (done < job.nos.length) return
    clearInterval(timer)
    job.nos.forEach(n => processing.delete(n))
    const outcome = review(job.user, job.nos, job.decision, job.reason)
    commit()
    onFinish(outcome, watchers.open)
    if (!watchers.open) toast(outcome.error || `${DECISION_NAMES[job.decision]}: ${outcome.done.length} of ${job.nos.length} claims processed`, outcome.error ? 'info' : 'ok')
  }, large ? 320 : 600)
  return watchers
}
