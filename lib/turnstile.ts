import { headers } from "next/headers";

export async function verifyTurnstileAndHoneypot({
  token,
  honeypot,
}: {
  token?: string;
  honeypot?: string;
}): Promise<{ ok: boolean; error?: string }> {
  // 1. Honeypot check: real users never fill the hidden field
  if (honeypot && honeypot.trim().length > 0) {
    return { ok: false, error: "Submission rejected." };
  }

  // 2. Cloudflare Turnstile verification
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "Bot protection is not configured." };
    }
    console.warn("[Turnstile] TURNSTILE_SECRET_KEY is not set; skipping check in non-production.");
    return { ok: true };
  }

  if (!token || !token.trim()) {
    return { ok: false, error: "Please complete the security check before submitting." };
  }

  try {
    const reqHeaders = await headers();
    const forwardedFor = reqHeaders.get("x-forwarded-for");
    const remoteip = forwardedFor ? forwardedFor.split(",")[0].trim() : undefined;

    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    if (remoteip) {
      body.set("remoteip", remoteip);
    }

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Security verification failed. Please try again." };
    }

    return { ok: true };
  } catch (err) {
    console.error("[Turnstile] Verification request failed:", err);
    return { ok: false, error: "Could not verify security check. Please try again." };
  }
}
