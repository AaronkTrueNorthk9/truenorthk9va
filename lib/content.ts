// Single source of truth for site copy. Swap placeholders for real info as it's finalized.

export const business = {
  name: "True North K9",
  tagline: "Give Your Dog Direction.",
  domain: "truenorthk9va.com",
  email: "aaron@truenorthk9va.com",
  serviceArea: ["Fredericksburg", "Stafford", "Spotsylvania"],
  serviceAreaState: "Virginia",
};

export const trainer = {
  name: "Aaron Busby",
  yearsExperience: 10,
  bio: "With over 10 years of experience working with dogs, I've had the opportunity to train and care for dogs of all ages, breeds, personalities, and energy levels. From puppy foundations to advanced obedience and behavioral challenges, my approach is built around clear communication, consistency, and understanding the individual dog in front of me. I believe there are no bad dogs. Every dog has the ability to learn, grow, and succeed with the right guidance. My goal is simple: give your dog direction.",
};

export type Service = {
  id: string;
  category: "training" | "care";
  name: string;
  price?: string;
  description: string;
  bullets?: string[];
  link?: { label: string; href: string };
  publicPlaceNote?: string;
};

export const services: Service[] = [
  {
    id: "puppy-foundation",
    category: "training",
    name: "Beginner Foundation",
    price: "$600",
    description:
      "Build the foundation for a well-mannered dog at any age. Beginner Foundation is for puppies and older dogs with little or no prior training. You’ll practice basic obedience, clear communication, and socialization, and learn how to address everyday behavior challenges. The course covers:",
    bullets: [
      "Biting/mouthing",
      "Jumping",
      "Potty training",
      "Crate training",
      "Chewing",
      "Basic impulse control",
      "Leash introduction",
      "Wait",
      "Recall foundation",
      "Socialization",
      "Handling",
      "Basic obedience",
      "Calmness/settling",
      "Owner communication",
    ],
  },
  {
    id: "expanded-obedience",
    category: "training",
    name: "Expanded Obedience",
    price: "$600",
    description:
      "Take your dog’s obedience to the next level. This course focuses on building reliability, focus, and impulse control through increased distance, duration, and distractions, giving you the tools to communicate clearly and give your dog direction in more challenging situations. This course will cover in depth:",
    bullets: [
      "Advanced recall",
      "Prolonged stays",
      "Distance commands",
      "Impulse control",
      "Loose-leash reliability",
      "Place/settle",
      "Focus around distractions",
      "Reliable response to commands",
      "Real-world application",
    ],
  },
  {
    id: "canine-good-citizen",
    category: "training",
    name: "Canine Good Citizen Prep and Evaluation",
    price: "$300",
    description:
      "This course includes three one-hour sessions with Aaron, held one week apart, covering preparation for all 10 Canine Good Citizen test items and the official CGC evaluation.",
    link: {
      label: "Read about the Canine Good Citizen test",
      href: "https://www.akc.org/products-services/training-programs/canine-good-citizen/",
    },
  },
  {
    id: "cgc-test",
    category: "training",
    name: "CGC Test (Evaluation Only)",
    price: "$20",
    description:
      "Have a trained dog that needs a Canine Good Citizen evaluation? This is for the test only. We would meet at a public place like Home Depot or Tractor Supply.",
    publicPlaceNote:
      "CGC evaluations are held in a public, dog-friendly place: Home Depot, Tractor Supply or Lowe's, or another dog-friendly spot you choose.",
  },
  {
    id: "private-training",
    category: "training",
    name: "Private Training",
    price: "$100 per hour",
    description:
      "A one-hour, one-on-one training session with Aaron focused on your dog’s specific needs and training goals. Whether you’re working on leash manners, coming when called, jumping, impulse control, or another behavior, each session is tailored to you and your dog.",
  },
  {
    id: "30-minute-visit",
    category: "care",
    name: "30-Minute Visit",
    price: "$25",
    description:
      "A 30-minute visit to care for your dog at home while you are away. Visits include:",
    bullets: [
      "Potty break",
      "Feeding and fresh water",
      "Playtime",
      "Medication, if needed",
    ],
  },
  {
    id: "1-hour-visit",
    category: "care",
    name: "1-Hour Visit",
    price: "$45",
    description:
      "A one-hour visit focused on walking, exercise, and outdoor activity. Visits include:",
    bullets: [
      "One-hour walk",
      "Exercise and activities that provide mental stimulation",
      "Potty break",
      "Practicing leash manners",
      "Medication, if needed",
    ],
  },
  {
    id: "multi-day-sitting",
    category: "care",
    name: "Multi-Day Dog Sitting",
    price: "$20 / $40",
    description:
      "For trips lasting several days, Aaron can create a dog-sitting package tailored to your schedule and your dog’s needs. The package can include multiple daily visits of 30 minutes or one hour, with the timing and care arranged around your dog’s usual routine.",
  },
];

export const consultation: Service & { credit: string } = {
  id: "consultation",
  category: "training",
  name: "1-Hour Consultation",
  price: "$50",
  description: "Not sure which training option is right for you?",
  credit: "Your $50 consultation fee will be deducted from the cost of your full training package if you enroll.",
};

export const heroQuote =
  "All dogs can thrive with the right guidance.";

export const mission =
  "From puppy foundations to expanded obedience, private training, and Canine Good Citizen preparation, True North K9 provides clear, practical training that helps you and your dog move forward together.";

export const comesToYou = {
  heading: "Training That Comes To You",
  body: "Aaron brings professional dog training directly to your home and other real-world environments where you and your dog need it most. Training in familiar surroundings allows Aaron to work with real-life distractions and situations, not just a classroom.",
  closing: "Give your dog direction, right where they live, learn, and grow.",
};

export const vision =
  "Aaron envisions a future where training and education help prevent dogs from losing their homes because of behavioral challenges. By giving owners the knowledge, skills, and confidence to understand and guide their dogs, Aaron strives to strengthen the human-dog relationship and help families overcome challenges that might otherwise lead to surrender. Aaron's vision is to help create a world where more dogs are given the opportunity to remain with the families who love them, fewer dogs are surrendered because of preventable behavioral issues, and training becomes a means of saving lives, one dog and one family at a time.";

export const philosophyIntro =
  "True North K9 believes that lasting training is built through repetition, consistency, and meaningful practice. The more opportunities a dog has to practice a behavior correctly, the stronger and more reliable that behavior becomes. Just as importantly, owners develop confidence and skill through repeated practice with their dogs.";

export const philosophyParagraphs = [
  {
    title: "Repetition Builds Reliability",
    description:
      "A dog can learn a command in a matter of minutes, but learning a command and reliably performing it are two very different things. Getting a dog to respond consistently, even when distractions, excitement, or challenging environments are present, takes repetition, practice, and consistency.",
  },
  {
    title: "The Owner's Energy Matters",
    description:
      "Dogs are highly responsive to the people around them. An owner's posture, body language, tone of voice, energy, and emotional state can all influence how a dog responds. When an owner is tense, frustrated, or uncertain, a dog may pick up on those signals and become more tense, distracted, or uncertain itself. Learning to remain calm, confident, and consistent is therefore an important part of becoming an effective handler.",
  },
  {
    title: "Practice Continues at Home",
    description:
      "Training does not end when a lesson is over. The work continues at home, on walks, in the community, and throughout everyday life. By consistently practicing the right behaviors in real-world situations, owners and dogs develop habits that become part of their everyday relationship.",
  },
  {
    title: "The Goal Is Teaching the Owner",
    description:
      "The goal is not simply to teach a dog what to do, but to help owners understand how to teach, reinforce, and maintain those behaviors over time. Through consistent practice and guidance, training becomes more than a set of commands; it becomes a lasting part of how dogs and their owners communicate and live together.",
  },
];

export type Principle = { title: string; description: string };

export const corePrinciples: Principle[] = [
  {
    title: "Clear Communication",
    description:
      "Training begins with communication. Owners learn how to communicate clearly, consistently, and effectively with their dogs while also learning to recognize and understand what their dogs are communicating in return. When both sides understand each other, meaningful progress can begin.",
  },
  {
    title: "Understanding Before Action",
    description:
      "Behavior has a reason. Owners should understand why their dogs behave the way they do rather than simply trying to suppress unwanted behavior. Understanding the underlying cause allows for better decisions and more effective solutions.",
  },
  {
    title: "Empower the Owner",
    description:
      "Training should give owners the knowledge, skills, and confidence to successfully guide their dogs long after training is complete. The goal is not to create dependence on a trainer, but to empower owners to become capable and confident handlers of their own dogs.",
  },
  {
    title: "Consistency Builds Confidence",
    description:
      "Dogs and people both benefit from clear and consistent expectations. Consistent communication, boundaries, and routines help dogs understand what is expected of them while giving owners greater confidence in how to respond. Clarity creates confidence for both dog and owner.",
  },
  {
    title: "Practical Training for Real Life",
    description:
      "Training should extend beyond the training session. Skills should be useful in the situations dogs and owners encounter every day, from the home and neighborhood to public spaces and unexpected challenges. The goal is not simply a well-trained dog in a controlled environment, but a dog and owner who can successfully navigate real life together.",
  },
  {
    title: "The Relationship Matters",
    description:
      "Training is more than teaching commands. A strong relationship is built through trust, communication, cooperation, and mutual understanding. Effective training should strengthen the bond between dog and owner rather than come at its expense.",
  },
  {
    title: "Every Dog Deserves a Chance",
    description:
      "Behavioral challenges do not define a dog's worth or potential. Effective training can help families overcome challenges, prevent avoidable surrender, and give dogs a better opportunity to remain successfully in the homes they know and love. Helping families overcome these challenges can ultimately help save lives and create better outcomes for both dogs and their owners.",
  },
];

export const testimonials = [
  {
    quote:
      "Aaron is very kind and professional. He is knowledgeable with dog behavior and how to correct it. He also knows how to differentiate various commands based off of the dog’s needs or behavior. He takes the time to get to know the client and you can just definitely tell he genuinely cares about the success of a dog’s training. He goes above and beyond to provide additional feedback or methods, and his classes always began and ended on time. I would highly recommend Aaron to help with your dog’s training.",
    author: "Jennifer E.",
    date: "Sep 9, 2026",
  },
  {
    quote:
      "The most trustworthy and talented dog trainer/sitter I have ever met! I trust my two babies with Aaron all the time. Highly recommend!",
    author: "Corey M.",
    date: "Sep 5, 2026",
  },
  {
    quote:
      "Aaron has been working with my boy Hutch since he was 6 months old. He is now 15 months and we have learned so much from Aaron. He really cares about your pup and provides a safe training environment where you can learn as an owner without feeling judged. Aaron also does a great job explaining skills and has different approaches to try if one way doesn’t work.",
    author: "Kaitlynn K.",
    date: "Jun 15, 2026",
  },
];
