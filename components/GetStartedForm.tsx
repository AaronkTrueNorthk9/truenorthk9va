"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { services, consultation, BOOKSY_URL } from "@/lib/content";

type Service = "training" | "care";
type Status = "idle" | "submitting" | "success" | "error";

const serviceAreas = [
  "Fredericksburg",
  "Stafford",
  "Falmouth",
  "Aquia Harbour",
  "Garrisonville",
  "Spotsylvania Courthouse",
  "Massaponax",
  "King George",
  "Dahlgren",
  "Lake of the Woods",
  "Port Royal",
  "Other",
];

const trainingNeeds = [
  "Puppy Training",
  "Basic Obedience",
  "Leash Pulling",
  "Recall",
  "Jumping",
  "Reactivity",
  "Fear / Anxiety",
  "Aggression Concerns",
  "Crate Training",
  "House Training",
  "Impulse Control",
  "Other",
];

const trainingInterests = [
  ...services.filter((service) => service.category === "training").map((service) => service.name),
  consultation.name,
  "Not sure, I'd like a recommendation",
];

const careTypes = [
  ...services.filter((service) => service.category === "care").map((service) => service.name),
  "Combination of Services",
];

const fieldClass =
  "mt-2 min-h-12 w-full rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-base text-navy-900 outline-none transition-colors placeholder:text-navy-900/35 focus:border-gold-600";
const choiceClass =
  "flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-navy-900/12 bg-white px-4 py-3 text-sm leading-relaxed text-navy-900 transition-colors hover:border-gold-500 has-checked:border-gold-500 has-checked:bg-gold-400/10";

export default function GetStartedForm({
  initialService = null,
  initialOffering = null,
}: {
  initialService?: Service | null;
  initialOffering?: string | null;
}) {
  const [service, setService] = useState<Service | null>(initialService);
  const [trainingInterest, setTrainingInterest] = useState(initialOffering ?? "");
  const [multipleVisits, setMultipleVisits] = useState(initialOffering === "Multi-Day Dog Sitting");
  const isConsultation = trainingInterest === consultation.name;
  const selectedCourse = services.find((item) =>
    item.name === trainingInterest &&
    ["puppy-foundation", "expanded-obedience", "canine-good-citizen", "cgc-test"].includes(item.id),
  );
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [careAnswers, setCareAnswers] = useState({
    medicalNeeds: "",
    behaviorConcerns: "",
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const values = (name: string) => data.getAll(name).map(String).join(", ");
    const selectedOptions =
      service === "training" ? values("trainingNeeds") : values("careTypes");

    if (!selectedOptions && !(service === "training" && (isConsultation || selectedCourse))) {
      setStatus("error");
      setErrorMessage(
        service === "training"
          ? "Select at least one area you would like help with."
          : "Select at least one type of care.",
      );
      return;
    }

    setStatus("submitting");
    setErrorMessage("");
    const lines =
      service === "training"
        ? [
            "Service requested: Dog Training",
            `Dog's name: ${value("dogName")}`,
            `Dog's age: ${value("dogAge")}`,
            `Breed / mix: ${value("breed")}`,
            `How long they have had the dog: ${value("timeOwned")}`,
            selectedCourse
              ? `Course coverage: ${selectedCourse.bullets?.join(", ") || selectedCourse.description}`
              : `Help needed: ${values("trainingNeeds") || "To discuss during the consultation"}`,
            `Health issues or food allergies: ${value("healthIssues")}`,
            value("otherTrainingNeed") && `Other need: ${value("otherTrainingNeed")}`,
            `Training interest: ${value("trainingInterest")}`,
            `Preferred start date: ${value("startDate")}`,
            "",
            "About the dog and goals:",
            value("dogDetails") || "Not provided",
            "",
            "General availability:",
            value("availability"),
          ]
        : [
            "Service requested: Dog Sitting & Visits",
            `Dog's name: ${value("dogName")}`,
            `Dog's age: ${value("dogAge")}`,
            `Breed / mix: ${value("breed")}`,
            `Number of dogs: ${value("dogCount")}`,
            `Type of care: ${values("careTypes")}`,
            `Preferred start date: ${value("startDate")}`,
            `Multiple visits requested: ${value("multipleVisits") ? "Yes" : "No"}`,
            value("endDate") && `Preferred end date: ${value("endDate")}`,
            `Preferred times: ${value("preferredTimes")}`,
            `Medical needs or medication: ${value("medicalNeeds")}`,
            value("medicalDetails") && `Medical details: ${value("medicalDetails")}`,
            `Behavioral concerns: ${value("behaviorConcerns")}`,
            value("behaviorDetails") && `Behavior details: ${value("behaviorDetails")}`,
            `Gets along with other dogs: ${value("dogFriendly")}`,
            `Service area: ${value("serviceArea") === "Other" ? value("otherServiceArea") : value("serviceArea")}`,
            "",
            "Anything else about the dog:",
            value("dogNotes") || "Not provided",
            "",
            "Care instructions:",
            value("careInstructions"),
            "",
            "Additional information:",
            value("additionalInformation") || "Not provided",
          ];

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: value("name"),
          phone: value("phone"),
          email: value("email"),
          message: lines.filter(Boolean).join("\n"),
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? "Your request could not be sent. Please try again.");
      }

      setStatus("success");
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Your request could not be sent.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-3xl border border-gold-500/35 bg-white p-7 sm:p-10" role="status">
        <p className="font-serif text-base italic text-gold-600">Request received</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-navy-900 sm:text-3xl">
          Thank you for contacting True North K9!
        </h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-navy-900/70">
          I&apos;ll review the information and contact you shortly to discuss your needs,
          confirm availability, and get you scheduled.
        </p>
        <Link href="/" className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full bg-navy-900 px-7 py-3 text-sm text-cream-50">
          Return Home
        </Link>
      </div>
    );
  }

  if (!service) {
    return (
      <section aria-labelledby="service-question">
        <p className="text-sm font-semibold text-gold-600">Step 1 of 2</p>
        <h2 id="service-question" className="mt-3 text-2xl font-semibold tracking-tight text-navy-900 sm:text-3xl">
          What service are you looking for?
        </h2>
        <p className="mt-3 text-navy-900/65">Choose one to see the questions relevant to your dog.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <button type="button" onClick={() => setService("training")} className="group rounded-2xl border border-navy-900/12 bg-white p-6 text-left transition-colors hover:border-gold-500 focus-visible:border-gold-500">
            <span className="flex size-10 items-center justify-center rounded-full bg-gold-400/20 text-lg text-gold-600" aria-hidden="true">01</span>
            <span className="mt-6 block text-xl font-semibold text-navy-900">Dog Training</span>
            <span className="mt-2 block text-sm leading-relaxed text-navy-900/60">Build skills, address behavior, or find the right training path.</span>
          </button>
          <button type="button" onClick={() => setService("care")} className="group rounded-2xl border border-navy-900/12 bg-white p-6 text-left transition-colors hover:border-gold-500 focus-visible:border-gold-500">
            <span className="flex size-10 items-center justify-center rounded-full bg-gold-400/20 text-lg text-gold-600" aria-hidden="true">02</span>
            <span className="mt-6 block text-xl font-semibold text-navy-900">Dog Sitting & Visits</span>
            <span className="mt-2 block text-sm leading-relaxed text-navy-900/60">Tell Aaron when you need care and what will help your dog feel at home.</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-900/10 pb-6">
        <div>
          <p className="text-sm font-semibold text-gold-600">Step 2 of 2</p>
          <p className="mt-1 font-semibold text-navy-900">{service === "training" ? "Dog Training" : "Dog Sitting & Visits"}</p>
        </div>
        <button type="button" onClick={() => setService(null)} className="min-h-11 rounded-full border border-navy-900/15 px-5 text-sm font-semibold text-navy-900 hover:border-gold-500">
          Change Service
        </button>
      </div>

      <fieldset>
        <legend className="text-xl font-semibold text-navy-900">About You</legend>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold text-navy-900">Your Name<input required name="name" autoComplete="name" className={fieldClass} /></label>
          <label className="text-sm font-semibold text-navy-900">Phone Number<input required name="phone" type="tel" autoComplete="tel" inputMode="tel" className={fieldClass} /></label>
          <label className="text-sm font-semibold text-navy-900 sm:col-span-2">Email<input required name="email" type="email" autoComplete="email" className={fieldClass} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xl font-semibold text-navy-900">About Your Dog</legend>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold text-navy-900">Dog&apos;s Name<input required name="dogName" className={fieldClass} /></label>
          <label className="text-sm font-semibold text-navy-900">Dog&apos;s Age<input required name="dogAge" className={fieldClass} placeholder="For example, 2 years" /></label>
          <label className="text-sm font-semibold text-navy-900">Breed / Mix<input required name="breed" className={fieldClass} /></label>
          {service === "training" ? (
            <label className="text-sm font-semibold text-navy-900">How long have you had your dog?<input required name="timeOwned" className={fieldClass} /></label>
          ) : (
            <label className="text-sm font-semibold text-navy-900">How many dogs need care?<input required name="dogCount" type="number" min="1" className={fieldClass} /></label>
          )}
        </div>
      </fieldset>

      {service === "training" ? (
        <>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Health &amp; Food Allergies</legend>
            <label className="mt-5 block text-sm font-semibold text-navy-900">Any health issues or food allergies I should be aware of?
              <textarea required name="healthIssues" rows={3} aria-describedby="health-issues-help" className={fieldClass} />
            </label>
            <p id="health-issues-help" className="mt-2 text-sm text-navy-900/65">If none, enter “None.”</p>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">What are you interested in?</legend>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {trainingInterests.map((interest) => <label key={interest} className={choiceClass}><input required type="radio" name="trainingInterest" value={interest} checked={interest === trainingInterest} onChange={() => setTrainingInterest(interest)} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" /><span>{interest}</span></label>)}
            </div>
          </fieldset>
          {selectedCourse ? (
            <div className="rounded-xl border border-gold-600/40 bg-gold-400/10 p-5">
              <h3 className="text-xl font-semibold text-navy-900">What {selectedCourse.name} covers</h3>
              <p className="mt-3 text-base leading-relaxed text-navy-900/80">{selectedCourse.description.replace(/ Topics include:$/, "")}</p>
              {selectedCourse.bullets && (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-navy-900/80">
                  {selectedCourse.bullets.map((topic) => <li key={topic}>{topic}</li>)}
                </ul>
              )}
              {selectedCourse.link && <a href={selectedCourse.link.href} className="mt-4 inline-block text-sm text-navy-900 underline underline-offset-4">{selectedCourse.link.label}</a>}
            </div>
          ) : (
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">What Can Aaron Help With?</legend>
            <p className="mt-2 text-sm text-navy-900/60">{isConsultation ? "Select any areas you would like to discuss, or leave this blank if you are unsure." : "Select all that apply."}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {trainingNeeds.map((need) => <label key={need} className={choiceClass}><input type="checkbox" name="trainingNeeds" value={need} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" /><span>{need}</span></label>)}
            </div>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Other training need<input name="otherTrainingNeed" className={fieldClass} /></label>
          </fieldset>
          )}
          {isConsultation && (
            <div className="rounded-xl border border-gold-600/40 bg-gold-400/10 p-5">
              <p className="font-semibold text-navy-900">1-hour consultation — {consultation.price}*</p>
              <p className="mt-2 text-sm leading-relaxed text-navy-900/75">*{consultation.credit}</p>
            </div>
          )}
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Tell Aaron about your dog</legend>
            <label className="mt-5 block text-sm font-semibold text-navy-900">{selectedCourse ? "Anything specific you’d like Aaron to know? (optional)" : "Please briefly describe what you’re experiencing and what you’d like help with"}<textarea required={!selectedCourse} name="dogDetails" rows={5} className={fieldClass} /></label>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Availability</legend>
            <label className="mt-5 block text-sm font-semibold text-navy-900">Preferred Start Date<input required name="startDate" type="date" className={fieldClass} /></label>
            <p className="mt-2 text-sm text-navy-900/65">Aaron will confirm your start date based on availability.</p>
            <label className="mt-5 block text-sm font-semibold text-navy-900">What days and times generally work best for you?<textarea required name="availability" rows={3} className={fieldClass} /></label>
          </fieldset>
        </>
      ) : (
        <>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">What type of care do you need?</legend>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {careTypes.map((care) => <label key={care} className={choiceClass}><input type="checkbox" name="careTypes" value={care} defaultChecked={care === initialOffering} onChange={(event) => { if (care === "Multi-Day Dog Sitting") setMultipleVisits(event.target.checked); }} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" /><span>{care}</span></label>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Dates &amp; Scheduling</legend>
            <p className="mt-2 text-sm text-navy-900/65">Aaron will confirm your requested dates and times based on availability.</p>
            <label className={`${choiceClass} mt-5`}>
              <input type="checkbox" name="multipleVisits" checked={multipleVisits} onChange={(event) => setMultipleVisits(event.target.checked)} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" />
              <span>I need multiple visits</span>
            </label>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-navy-900">Preferred Start Date<input required name="startDate" type="date" className={fieldClass} /></label>
              {multipleVisits && <label className="text-sm font-semibold text-navy-900">Preferred End Date (optional)<input name="endDate" type="date" className={fieldClass} /></label>}
              <label className="text-sm font-semibold text-navy-900 sm:col-span-2">Preferred Visit / Walk Times<input required name="preferredTimes" className={fieldClass} /></label>
            </div>
          </fieldset>
          <fieldset className="space-y-7">
            <legend className="text-xl font-semibold text-navy-900">Care Details</legend>
            {[["medicalNeeds", "Does your dog have any medical needs or require medication?"], ["behaviorConcerns", "Are there any behavioral concerns I should know about?"]].map(([name, question]) => (
              <div key={name}>
                <p className="text-sm font-semibold text-navy-900">{question}</p>
                <div className="mt-3 flex flex-wrap gap-3">{["No", "Yes"].map((answer) => <label key={answer} className={choiceClass}><input required type="radio" name={name} value={answer} checked={careAnswers[name as keyof typeof careAnswers] === answer} onChange={() => setCareAnswers((current) => ({ ...current, [name]: answer }))} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" /><span>{answer}</span></label>)}</div>
                {careAnswers[name as keyof typeof careAnswers] === "Yes" && (
                  <label className="mt-3 block text-sm font-semibold text-navy-900">Please explain<input required name={name === "medicalNeeds" ? "medicalDetails" : "behaviorDetails"} className={fieldClass} /></label>
                )}
              </div>
            ))}
            <div>
              <p className="text-sm font-semibold text-navy-900">Does your dog get along with other dogs?</p>
              <div className="mt-3 flex flex-wrap gap-3">{["Yes", "No", "Unsure"].map((answer) => <label key={answer} className={choiceClass}><input required type="radio" name="dogFriendly" value={answer} className="mt-0.5 size-5 accent-[var(--color-gold-500)]" /><span>{answer}</span></label>)}</div>
            </div>
            <label className="block text-sm font-semibold text-navy-900">Anything else I should know about your dog?<textarea name="dogNotes" rows={4} className={fieldClass} /></label>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Care Instructions</legend>
            <label className="mt-5 block text-sm font-semibold text-navy-900">Feeding, medication, routines, home access, or other important instructions<textarea required name="careInstructions" rows={5} className={fieldClass} /></label>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Service Area</legend>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-navy-900">City or area<select required name="serviceArea" className={fieldClass} defaultValue=""><option value="" disabled>Select your area</option>{serviceAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
              <label className="text-sm font-semibold text-navy-900">If other, enter your area<input name="otherServiceArea" className={fieldClass} /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-xl font-semibold text-navy-900">Additional Information</legend>
            <label className="mt-5 block text-sm font-semibold text-navy-900">Is there anything else you&apos;d like me to know?<textarea name="additionalInformation" rows={4} className={fieldClass} /></label>
          </fieldset>
        </>
      )}

      {status === "error" && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{errorMessage}</p>}
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button type="submit" disabled={status === "submitting"} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-gold-500 px-8 py-3 text-base font-medium text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60 sm:w-auto">
            {status === "submitting" ? "Sending..." : service === "training" ? (isConsultation ? "Send Consultation Request" : "Send Training Request") : "Send Care Request"}
          </button>
          <a
            href={BOOKSY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full border-2 border-gold-500 bg-transparent px-8 py-3 text-base font-medium text-navy-900 no-underline transition-colors hover:bg-gold-500/10 hover:no-underline sm:w-auto"
          >
            Book Online Now
          </a>
        </div>
        <p className="mt-3 text-sm text-navy-900/65">Have questions first? Send a request. Ready to pick a time? Book online.</p>
      </div>
    </form>
  );
}
