import { redirect } from "next/navigation";

// Old consultation link: goes straight to booking the consultation.
export default function BookConsultationPage() {
  redirect("/book?service=consult");
}
