import { Resend } from "resend";
import { business } from "@/lib/content";

export type ContactSubmission = {
  name: string;
  email: string;
  phone?: string;
  message: string;
};

// EMAIL_DRY_RUN=1 prints emails to the server log instead of sending them (local testing).
const dryRun = () => process.env.EMAIL_DRY_RUN === "1";
const fromAddress = () => process.env.RESEND_FROM_EMAIL ?? business.name + " Website <onboarding@resend.dev>";

export async function sendEmail(msg: { to: string; subject: string; text: string; html?: string; replyTo?: string }) {
  if (dryRun()) {
    console.log("[EMAIL_DRY_RUN] to:", msg.to, "| subject:", msg.subject + "\n" + msg.text + (msg.html ? "\n[HTML]\n" + msg.html + "\n[/HTML]" : "") + "\n[/EMAIL_DRY_RUN]");
    return { dryRun: true };
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("Email is not configured yet (missing RESEND_API_KEY).");
  const { error } = await new Resend(apiKey).emails.send({ from: fromAddress(), to: msg.to, replyTo: msg.replyTo, subject: msg.subject, text: msg.text, ...(msg.html ? { html: msg.html } : {}) });
  if (error) throw new Error(error.message);
  return { dryRun: false };
}

export async function sendContactEmail(submission: ContactSubmission) {
  await sendEmail({
    to: process.env.CONTACT_TO_EMAIL ?? business.email,
    replyTo: submission.email,
    subject: "New inquiry from " + submission.name,
    text: [
      "Name: " + submission.name,
      "Email: " + submission.email,
      "Phone: " + (submission.phone || "Not provided"),
      "",
      submission.message,
    ].join("\n"),
  });
}
