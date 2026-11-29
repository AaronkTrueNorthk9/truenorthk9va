"use client";

import { useState } from "react";

type Status = "idle" | "submitting" | "success" | "error";

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Something went wrong. Please try again.");
      }

      setStatus("success");
      form.reset();
    } catch (err) {
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl border border-gold-500/30 bg-navy-900 p-8 text-center">
        <p className="font-serif text-xl text-cream-50">Thanks for reaching out!</p>
        <p className="mt-2 text-sm text-cream-100/75">
          Aaron will get back to you as soon as possible.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <input
          required
          name="name"
          aria-label="Your name"
          autoComplete="name"
          placeholder="Your name"
          className="rounded-lg border border-white/15 bg-navy-900 px-4 py-3 text-sm text-cream-50 placeholder:text-cream-100/40 focus:border-gold-500 focus:outline-none"
        />
        <input
          required
          type="email"
          name="email"
          aria-label="Email address"
          autoComplete="email"
          placeholder="Email address"
          className="rounded-lg border border-white/15 bg-navy-900 px-4 py-3 text-sm text-cream-50 placeholder:text-cream-100/40 focus:border-gold-500 focus:outline-none"
        />
      </div>
      <input
        name="phone"
        type="tel"
        aria-label="Phone number"
        autoComplete="tel"
        inputMode="tel"
        placeholder="Phone (optional)"
        className="w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-3 text-sm text-cream-50 placeholder:text-cream-100/40 focus:border-gold-500 focus:outline-none"
      />
      <textarea
        required
        name="message"
        aria-label="How Aaron can help with your dog"
        rows={4}
        placeholder="Tell Aaron about your dog and what you're looking for help with"
        className="w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-3 text-sm text-cream-50 placeholder:text-cream-100/40 focus:border-gold-500 focus:outline-none"
      />
      {status === "error" && (
        <p className="text-sm text-red-400">{errorMessage}</p>
      )}
      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex min-h-11 items-center rounded-full bg-gold-500 px-7 py-3 text-sm text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60"
      >
        {status === "submitting" ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
