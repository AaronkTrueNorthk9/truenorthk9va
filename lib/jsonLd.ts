import {
  business,
  consultation,
  services,
  trainer,
  type Service,
} from "@/lib/content";

const siteUrl = `https://${business.domain}`;

export const siteDescription =
  "Give your dog direction. Dog training by an AKC CGC Evaluator serving Fredericksburg, Stafford, and Spotsylvania, VA: puppy foundations, expanded obedience, private training, Canine Good Citizen preparation, and dog sitting.";

function offerFromService(service: Service) {
  const offer: Record<string, unknown> = {
    "@type": "Offer",
    itemOffered: {
      "@type": "Service",
      name: service.name,
      description: service.description,
    },
    url: `${siteUrl}/get-started`,
  };

  if (service.price) {
    const price = service.price.replace(/[^0-9.]/g, "");
    offer.price = price;
    offer.priceCurrency = "USD";

    if (service.price.includes("per hour")) {
      offer.priceSpecification = {
        "@type": "UnitPriceSpecification",
        price,
        priceCurrency: "USD",
        unitText: "HOUR",
      };
    }
  }

  return offer;
}

export function businessJsonLd() {
  const cgcCredential = {
    "@type": "EducationalOccupationalCredential",
    name: "AKC Canine Good Citizen (CGC) Evaluator",
    credentialCategory: "certification",
    recognizedBy: {
      "@type": "Organization",
      name: "American Kennel Club",
      url: "https://www.akc.org/",
    },
  };

  const trainerPerson = {
    "@type": "Person",
    name: trainer.name,
    hasCredential: cgcCredential,
    knowsAbout: [
      "Dog training",
      "Canine Good Citizen",
      "In-home dog training",
      "Dog sitting",
    ],
  };

  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "ProfessionalService"],
    name: business.name,
    url: siteUrl,
    email: business.email,
    description: siteDescription,
    slogan: business.tagline,
    image: `${siteUrl}/opengraph-image.png`,
    logo: `${siteUrl}/truenorthk9logoflattened.svg`,
    areaServed: business.serviceArea.map((city) => ({
      "@type": "City",
      name: city,
      containedInPlace: {
        "@type": "State",
        name: business.serviceAreaState,
      },
    })),
    founder: trainerPerson,
    employee: trainerPerson,
    hasCredential: cgcCredential,
    knowsAbout: trainerPerson.knowsAbout,
    makesOffer: [...services, consultation].map(offerFromService),
  };
}
