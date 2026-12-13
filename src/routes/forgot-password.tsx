import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { AuthShell } from "@/routes/login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/lib/api";
import {
  completePasswordReset,
  requestPasswordReset,
  takePasswordRecoveryProof,
} from "@/lib/auth-api";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Password Recovery — PINDI CRUST" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const checked = useRef(false);
  const pending = useRef(false);
  const [proof, setProof] = useState<string | null | undefined>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"requested" | "changed" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!checked.current) {
      checked.current = true;
      setProof(takePasswordRecoveryProof());
    }

    function readNewLink() {
      const token = takePasswordRecoveryProof();
      if (token === null || pending.current) return;
      setProof(token);
      setPassword("");
      setConfirmation("");
      setResult(null);
      setError("");
    }

    window.addEventListener("hashchange", readNewLink);
    return () => window.removeEventListener("hashchange", readNewLink);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || proof === undefined) return;
    setError("");

    if (proof === null && !z.string().email().safeParse(email.trim()).success) {
      setError("Enter a valid email address.");
      return;
    }
    if (
      proof !== null &&
      (password !== confirmation ||
        new TextEncoder().encode(password).length > 72)
    ) {
      setError(
        password !== confirmation
          ? "The passwords must match."
          : "Use at most 72 bytes for your password.",
      );
      return;
    }

    pending.current = true;
    setSubmitting(true);
    try {
      if (proof !== null) {
        await completePasswordReset(proof, password);
        setProof(null);
        setPassword("");
        setConfirmation("");
        setResult("changed");
      } else {
        await requestPasswordReset(email);
        setResult("requested");
      }
    } catch (failure) {
      setError(
        errorMessage(
          failure,
          proof !== null
            ? "Your password could not be changed. Request a new reset link and try again."
            : "Password recovery is unavailable right now. Try again later.",
        ),
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  function showRequestForm() {
    setProof(null);
    setPassword("");
    setConfirmation("");
    setError("");
    setResult(null);
  }

  const updating = proof !== null && proof !== undefined;

  return (
    <AuthShell
      title={updating ? "Choose a new password" : "Password recovery"}
      subtitle={
        updating
          ? "Enter and confirm a new password for your account."
          : "Request a reset link for your account."
      }
      footer={
        <Link className="font-semibold text-primary underline" to="/login">
          Back to sign in
        </Link>
      }
    >
      {proof === undefined ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading password recovery…
        </p>
      ) : result === "changed" ? (
        <>
          <p className="text-sm" role="status">
            Your password was changed.
          </p>
          <Button asChild className="mt-4 w-full" variant="hero">
            <Link to="/login">Sign in with your new password</Link>
          </Button>
        </>
      ) : result === "requested" ? (
        <>
          <p className="text-sm" role="status">
            If an account exists for that email, look for reset instructions in
            your inbox.
          </p>
          <Button
            className="mt-4 w-full"
            variant="outline"
            onClick={showRequestForm}
          >
            Try another email
          </Button>
        </>
      ) : (
        <form method="post" onSubmit={submit} className="space-y-4">
          {updating ? (
            <>
              <div className="grid gap-2">
                <Label htmlFor="recovery-password">New password</Label>
                <Input
                  id="recovery-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="recovery-confirmation">
                  Confirm new password
                </Label>
                <Input
                  id="recovery-confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="recovery-email">Email</Label>
              <Input
                id="recovery-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          )}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            variant="hero"
            className="w-full"
            disabled={submitting}
          >
            {submitting
              ? "Please wait…"
              : updating
                ? "Change password"
                : "Request reset link"}
          </Button>
          {updating && (
            <Button
              variant="outline"
              className="w-full"
              type="button"
              disabled={submitting}
              onClick={showRequestForm}
            >
              Request a new link
            </Button>
          )}
        </form>
      )}
    </AuthShell>
  );
}
