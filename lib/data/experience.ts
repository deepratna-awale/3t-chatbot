// Work history shown by the About page's [SHOW_EXPERIENCE] card, newest first
export interface ExperienceRole {
  title: string;
  company: string;
  location: string;
  duration: string;
  bullets: string[];
}

export const experience: ExperienceRole[] = [
  {
    title: 'Senior Software Engineer, Agentic AI',
    company: 'Nasdaq',
    location: "St. John's, NL",
    duration: 'May 2026 – Present',
    bullets: [
      'Build production AI agents end to end',
      'Build the shared pipeline other developers use to build and ship agents',
      'Halved a production agent’s latency while improving specificity and recall',
      'Ship with Python, Kotlin, Java, Terraform, Docker and CI/CD',
    ],
  },
  {
    title: 'Generative AI Associate',
    company: 'Innodata Inc.',
    location: 'Toronto, ON',
    duration: 'Aug 2025 – May 2026',
    bullets: [
      'Evaluated and rated model outputs for Meta on quality and accuracy',
      'Contributed to open-source Redlite for toxicity and benchmark testing',
      'Collected and augmented datasets to reduce model overfitting',
    ],
  },
];
