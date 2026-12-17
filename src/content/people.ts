// Directors, teachers and testimonials, taken from the AEH Education Hub Canva site.
export type Teacher = { id: string; name: string; subjects: string; qualification: string; bio: string; photo?: string };
export type Director = { name: string; role: string; qualification: string; photo?: string };
export type Testimonial = { name: string; course: string; text: string };

export const TEACHERS: Teacher[] = [
  {
    id: "mobina-usman", name: "Mobina Usman", subjects: "Mathematics",
    qualification: "MSc Mathematics, LUMS · 25+ years experience",
    bio: "Turning complex concepts into simple solutions and building confidence with every calculation.",
    photo: "/images/people/mobina-usman.jpg",
  },
  {
    id: "alishba-kashif", name: "Alishba Kashif", subjects: "AL Business, OL (ICT, Islamiat, Pak studies, chemistry)",
    qualification: "BS Arch. · 3 years experience",
    bio: "Building knowledge, shaping perspectives, inspiring success.",
    photo: "/images/people/alishba-kashif.jpg",
  },
  {
    id: "hoor-mehtab", name: "Hoor Mehtab", subjects: "Biology, Chemistry, Psychology",
    qualification: "MBBS, Pre-Medical Mentor · 5 years experience",
    bio: "Biology made visual, memorable and exam-ready.",
    photo: "/images/people/hoor-mehtab.jpg",
  },
  {
    id: "zainab-ali", name: "Zainab Ali", subjects: "English & Mathematics (Grade 1–8)",
    qualification: "BEd, M.A. English · 7 years experience",
    bio: "Builds confident young learners with patience and play.",
  },
];

export const DIRECTORS: Director[] = [
  { name: "Alishba Kashif", role: "Director", qualification: "BS Architecture", photo: "/images/people/alishba-kashif.jpg" },
  { name: "Eman Shahzad", role: "Director", qualification: "BS Computer Engineering", photo: "/images/people/eman-shahzad.jpg" },
  { name: "Hoor Mehtab", role: "Director", qualification: "MBBS", photo: "/images/people/hoor-mehtab.jpg" },
];

export const TESTIMONIALS: Testimonial[] = [
  { name: "Ayesha", course: "A Levels", text: "AEH teachers make every concept clear and the environment is so supportive. I feel more confident than ever." },
  { name: "Sana", course: "O Levels", text: "The recorded lectures are a lifesaver — I can revisit difficult topics whenever I need." },
  { name: "Mrs. Malik", course: "Parent", text: "My daughter looks forward to every class. The teachers are patient and encouraging." },
];

export const UNASSIGNED: Teacher = { id: "", name: "To be assigned", subjects: "", qualification: "", bio: "" };

export function teacherById(id: string): Teacher {
  return TEACHERS.find((t) => t.id === id) ?? UNASSIGNED;
}

export function initials(name: string) {
  return name
    .replace(/^(Mr|Ms|Mrs|Dr|Sir|Miss)\.?\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
}
