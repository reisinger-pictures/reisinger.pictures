export type TestimonialTypeMeta = {
  title: string;
  description: string;
};

export const testimonialTypes: Record<string, TestimonialTypeMeta> = {
  beauty: {
    title: "Beauty Kundenerfahrungen",
    description: "Echte Kundenbewertungen & Erfahrungen zu Beauty- und Portrait-Fotoshootings in Linz bei Florian Reisinger. Authentische Stimmen, Ratings und Einblicke."
  },
  akt: {
    title: "Boudoir, Fine Art & Akt Kundenerfahrungen",
    description: "Vertrauensvolle Kundenbewertungen & Erfahrungen zu Boudoir-, Fine-Art- und Akt-Fotoshootings in Linz bei Florian Reisinger. Diskretion, Wohlfühlatmosphäre und Ergebnisse, die begeistern."
  },
  couples: {
    title: "Pärchen Kundenerfahrungen",
    description: "Kundenbewertungen & Erfahrungen von Paaren zu ihren Fotoshootings mit Florian Reisinger in Linz und Oberösterreich. Authentische Erlebnisse und zufriedene Kunden."
  },
  sport: {
    title: "Sport Kundenerfahrungen",
    description: "Kundenbewertungen & Erfahrungen zur Sportfotografie von Florian Reisinger. Vereine, Agenturen und Sportler loben Bundesliga-Erfahrung, verlässliche Bildbereitstellung und PR-wirksame Bilder."
  }
};
