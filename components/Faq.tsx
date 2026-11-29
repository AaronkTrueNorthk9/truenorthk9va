import Accordion from "@/components/Accordion";

const questions = [
  {
    title: "Where does training take place?",
    description:
      "True North K9 comes to you. Sessions can take place at home and in real-world environments where you and your dog need the skills most.",
  },
  {
    title: "What areas do you serve?",
    description:
      "True North K9 serves Fredericksburg, Stafford, and Spotsylvania, Virginia.",
  },
  {
    title: "Can you help beyond basic obedience?",
    description:
      "Yes. Expanded Obedience builds on basic skills. Private Training addresses specific goals or behaviors, and Canine Good Citizen Prep and Evaluation includes three weekly one-hour sessions covering preparation for all 10 test items and the official CGC evaluation.",
  },
  {
    title: "Do you offer care services too?",
    description:
      "Yes. Sitting services include 30-minute visits for $25, 1-hour visits for $45, and customized multi-day dog-sitting packages tailored to your schedule and your dog’s needs.",
  },
  {
    title: "How do I get started?",
    description:
      "Complete the Get Started form and tell Aaron about your dog, your goals, and the service you need. Aaron will review your request and help identify the most appropriate next step.",
  },
];

export default function Faq() {
  return (
    <section className="site-gutter section-space bg-navy-900">
      <div className="max-w-3xl">
        <h2 className="font-deco text-3xl font-normal text-cream-50 sm:text-4xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-10">
          <Accordion items={questions} tone="dark" />
        </div>
      </div>
    </section>
  );
}
