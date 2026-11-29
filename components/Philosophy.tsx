import {
  vision,
  philosophyIntro,
  philosophyParagraphs,
  corePrinciples,
} from "@/lib/content";
import Accordion from "@/components/Accordion";

const approachTopics = [
  ...philosophyParagraphs,
  { title: "Aaron's Vision", description: vision },
];

export default function Philosophy() {
  return (
    <section id="philosophy" className="site-gutter section-space bg-cream-50">
      <div className="max-w-3xl">
        <div>
          <p className="font-serif text-base italic tracking-wide text-gold-600">
            Aaron&rsquo;s Training Philosophy
          </p>
          <h2 className="mt-3 font-deco text-3xl font-normal text-navy-900 sm:text-4xl">
            Training that lasts a lifetime
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-navy-900/80">
            {philosophyIntro}
          </p>
        </div>

        <div className="mt-14">
          <h3 className="font-deco text-2xl font-normal text-navy-900">
            Aaron&rsquo;s Approach
          </h3>
          <div className="mt-2">
            <Accordion items={approachTopics} />
          </div>
        </div>

        <div className="mt-14">
          <h3 className="font-deco text-2xl font-normal text-navy-900">
            Core Principles
          </h3>
          <div className="mt-2">
            <Accordion items={corePrinciples} />
          </div>
        </div>
      </div>
    </section>
  );
}
