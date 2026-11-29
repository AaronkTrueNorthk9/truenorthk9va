import { Resend } from "resend";
import { business } from "@/lib/content";

export type ContactSubmission = {
  name: string;
  email: string;
  phone?: string;
  message: string;
};

export async function sendContactEmail(submission: ContactSubmission) {
  const apiKey = process.env.RESEND_API_KEY;
  const toAddress = process.env.CONTACT_TO_EMAIL ?? business.email;
  const fromAddress =
    process.env.RESEND_FROM_EMAIL ?? `${business.name} Website <onboarding@resend.dev>`;

  if (!apiKey) {
    throw new Error("Email is not configured yet (missing RESEND_API_KEY).");
  }

  const resend = new Resend(apiKey);

  const { error } = await resend.emails.send({
    from: fromAddress,
    to: toAddress,
    replyTo: submission.email,
    subject: `New inquiry from ${submission.name}`,
    text: [
      `Name: ${submission.name}`,
      `Email: ${submission.email}`,
      `Phone: ${submission.phone || "Not provided"}`,
      "",
      submission.message,
    ].join("\n"),
  });

  if (error) {
    throw new Error(error.message);
  }
}
