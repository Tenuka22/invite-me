import { Button, Field, Input } from "@invite-me/ui/components";
import { OtpField } from "@invite-me/ui/components/otp-field";
import { type FormEvent, useState } from "react";

import { authClient, clearSession } from "@/lib/auth-client";

const LENGTH = 6;

/** Sign in with a code sent by email. The first sign-in also makes the account. */
export function EmailSignIn({ returnTo }: { returnTo: string }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter your email address, like name@example.com.");
      return;
    }
    setBusy(true);
    setError(undefined);
    const result = await authClient.emailOtp.sendVerificationOtp({ email: address, type: "sign-in" });
    setBusy(false);
    if (result.error) {
      setError(result.error.status === 429 ? result.error.message : "We couldn't send the code. Check the address and try again.");
      return;
    }
    setCode("");
    setSentTo(address);
  }

  async function verify(otp: string) {
    if (!sentTo || otp.length < LENGTH) return;
    setBusy(true);
    setError(undefined);
    const result = await authClient.signIn.emailOtp({ email: sentTo, otp });
    if (result.error) {
      setBusy(false);
      setCode("");
      setError(result.error.code === "INVALID_OTP" ? "That code isn't right. Check the email and try again." : "That code has expired. Send a new one.");
      return;
    }
    clearSession();
    // A full load, so every page starts from the new session.
    window.location.assign(returnTo);
  }

  if (!sentTo) {
    return (
      <form onSubmit={(e) => void send(e)} noValidate className="grid gap-3">
        <Field label="Email" error={error}>
          <Input type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Send me a code
        </Button>
      </form>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
      className="grid gap-4"
    >
      <OtpField
        label="Your code"
        length={LENGTH}
        value={code}
        onValueChange={setCode}
        onValueComplete={(value) => void verify(value)}
        description={`Sent to ${sentTo}. It works for 10 minutes.`}
        error={error}
        disabled={busy}
      />
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={code.length < LENGTH}>
        Sign in
      </Button>
      <div className="flex flex-wrap gap-x-4">
        <Button variant="ghost" disabled={busy} onClick={() => void send()}>
          Send a new code
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setSentTo(null);
            setError(undefined);
          }}
        >
          Use another email
        </Button>
      </div>
    </form>
  );
}
