// Workshops, taken from the AEH Education Hub Canva site. Dates are YYYY-MM-DD (Pakistan time).
export type Workshop = {
  id: string;
  title: string;
  date: string;
  time?: string;
  host?: string;
  fee: string;
  seats?: number;
  text: string;
  completed?: boolean;
  extras?: string;
};

export const WORKSHOPS: Workshop[] = [
  { id: "w1", title: "Study Skills & Exam Strategy", date: "2026-12-24", time: "11:00", host: "Ayesha Noor", fee: "Free", seats: 40, text: "Learn how to plan revision, manage time and approach exam papers with calm confidence." },
  { id: "w2", title: "Public Speaking for Students", date: "2026-12-31", time: "15:00", host: "Zainab Ali", fee: "Fee to be confirmed", seats: 30, text: "Build confidence speaking in class, interviews and presentations." },
  { id: "w3", title: "Intro to Data & Excel", date: "2027-01-07", time: "14:00", host: "Sara Iqbal", fee: "Fee to be confirmed", seats: 25, text: "Practical spreadsheets and data skills for the future workplace." },
  { id: "wp1", title: "First Aid Workshop & Breast Cancer Awareness", date: "2026-11-06", fee: "PKR 1,000", completed: true, extras: "Recordings & certificate", text: "A completed workshop on first aid and breast cancer awareness. Recordings are available and certificates are issued to attendees." },
  { id: "wp2", title: "AI Content Creation", date: "2026-09-26", fee: "PKR 1,000", completed: true, extras: "Recordings & certificate", text: "A completed workshop on creating content with AI tools. Recordings are available and certificates are issued to attendees." },
];

export const WORKSHOP_PERKS = ["Practical Learning", "Expert Trainers", "Certificates Provided"];

export const upcomingWorkshops = () => WORKSHOPS.filter((w) => !w.completed).sort((a, b) => a.date.localeCompare(b.date));
export const completedWorkshops = () => WORKSHOPS.filter((w) => w.completed).sort((a, b) => b.date.localeCompare(a.date));
export const getWorkshop = (id: string) => WORKSHOPS.find((w) => w.id === id);
