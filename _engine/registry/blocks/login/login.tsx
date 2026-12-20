// @duwop/login: the sign-in page. The app wires onSubmit (and any providers) and sets the words; the look is DUWOP's.
import { type FormEvent, type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

export type LoginProvider = { label: string; icon?: ReactNode; onClick: () => unknown }

export type LoginProps = {
  brand: { name: ReactNode; mark?: ReactNode }
  /** Sign in with the form's values. Throw or reject with an Error to show its message under the form. */
  onSubmit: (v: { email: string; password: string }) => unknown
  title?: ReactNode
  description?: ReactNode
  submitLabel?: string
  /** "Continue with …" buttons above the form. */
  providers?: LoginProvider[]
  /** Leave out to hide the "Forgot password?" link. */
  forgotHref?: string
  /** Under the card, e.g. "No account? Ask the admin." */
  footer?: ReactNode
  /** An error the app already knows (e.g. from the URL after a failed redirect). */
  error?: string
}

export function Login({
  brand,
  onSubmit,
  title = "Sign in",
  description,
  submitLabel = "Sign in",
  providers = [],
  forgotHref,
  footer,
  error,
}: LoginProps) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | undefined>()
  const shown = failed ?? error

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setFailed(undefined)
    try {
      await onSubmit({ email: String(f.get("email") ?? ""), password: String(f.get("password") ?? "") })
    } catch (err) {
      setFailed(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-duwop-block="login" className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-4">
      <div className="flex items-center gap-2 text-lg font-semibold">
        {brand.mark}
        <span>{brand.name}</span>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="grid gap-4">
          {providers.length > 0 && (
            <>
              <div className="grid gap-2">
                {providers.map((p) => (
                  <Button key={p.label} type="button" variant="outline" onClick={() => p.onClick()} disabled={busy}>
                    {p.icon}
                    {p.label}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <Separator className="flex-1" />
                or
                <Separator className="flex-1" />
              </div>
            </>
          )}
          <form onSubmit={submit} className="grid gap-4" aria-describedby={shown ? "login-error" : undefined}>
            <div className="grid gap-2">
              <Label htmlFor="login-email">Email</Label>
              <Input id="login-email" name="email" type="email" autoComplete="username" required disabled={busy} />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                {forgotHref && (
                  <a href={forgotHref} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                    Forgot password?
                  </a>
                )}
              </div>
              <Input id="login-password" name="password" type="password" autoComplete="current-password" required disabled={busy} />
            </div>
            {shown && (
              <p id="login-error" role="alert" className="text-sm text-destructive">
                {shown}
              </p>
            )}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Signing in…" : submitLabel}
            </Button>
          </form>
        </CardContent>
        {footer && <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>}
      </Card>
    </div>
  )
}
