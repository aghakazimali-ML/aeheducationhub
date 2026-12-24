// Site-wide details, taken from the AEH Education Hub Canva site.
export const SITE = {
  name: "AEH Education Hub",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://aeheducationhub.vercel.app",
  tagline: "Learn • Grow • Achieve.",
  motto: "Together towards a brighter future.",
  description:
    "AEH Education Hub is an online learning platform providing high-quality education and skill-building opportunities for students of all ages — from Grade 1 to A Levels and university entry tests.",
  email: "aeh.educationofficial@gmail.com",
  phone: "0328 7245892",
  tel: "+923287245892",
  instagramHandle: "@aeh.educationofficial",
  address: "Online classes — available across Pakistan and abroad",
  social: {
    instagram: "https://instagram.com/aeh.educationofficial",
    facebook: "", // add the Facebook page link when the client shares it; the button appears once set
    whatsapp: "https://wa.me/923287245892",
  },
} as const;

export type SocialNetwork = keyof typeof SITE.social;

// Free-version switch. The paid LMS features (lectures and notes uploads, attendance, marks) are
// built but stay hidden until the advanced package is enabled.
export const FEATURES = {
  resources: false,
  attendance: true, // students are marked present when they press Join; teachers and admins can adjust
  marks: false,
  fees: false, // fee tracking (admin Fees page, student My Fees, parent Fees): part of the paid package
} as const;

// How students and parents pay, shown on their Fees page. Add the academy's real account details here,
// e.g. { label: "JazzCash", value: "0300 0000000 (Account name)" }. Nothing is shown for an empty list.
export const FEE_PAYMENT = {
  note: "Pay by JazzCash, Easypaisa or bank transfer, then send the receipt on WhatsApp. Your fee is marked paid once the admin confirms it.",
  accounts: [] as { label: string; value: string }[],
};

export const FAQS: [string, string][] = [
  ["How do I enrol?", "Register on the website and pick your course. Our team confirms your seat and fee, an admin approves your registration and creates your student account, and you can then log in to your portal."],
  ["Can I watch lectures again?", "Yes. Recorded lectures stay available for the length of your course."],
  ["How do live classes work?", "Join from your student portal when the session starts: your timetable shows each class with its Google Meet link. Past sessions are recorded where available."],
  ["How do I get a certificate?", "Certificates are issued by the admin when a course or workshop is completed."],
  ["Which boards and levels do you teach?", "Cambridge A Levels and O Levels / IGCSE, Matric and FSC (Punjab Board / FBISE), ECAT and MDCAT entry-test preparation, and Grade 1–8."],
  ["How do I pay the fee?", "Fees are shared when your registration is confirmed. You can pay via JazzCash, Easypaisa or bank transfer and send us the reference."],
];
