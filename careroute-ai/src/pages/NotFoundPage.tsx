import { ArrowLeft } from 'lucide-react'
import { ButtonLink, PageShell } from '../components/ui'

export function NotFoundPage() {
  return (
    <PageShell width="sm" eyebrow="404" title="This page doesn’t exist" intro="The link may be broken, or the page may have moved.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/" icon={ArrowLeft} variant="secondary">Back to home</ButtonLink>
        <ButtonLink to="/services">Request an appointment</ButtonLink>
      </div>
    </PageShell>
  )
}
