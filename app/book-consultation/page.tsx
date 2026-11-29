import { redirect } from "next/navigation";

export default function BookConsultationPage() {
  redirect("/get-started?service=training&offering=consultation");
}
