/* AEH Education Hub — site content.
   Edit this file to change courses, teachers, workshops, directors and testimonials.
   Values marked "PLACEHOLDER" are sample content: replace them with real details. */

const SITE = {
  name: "AEH Education Hub",
  tagline: "Learn • Grow • Achieve.",
  email: "info@aeheducationhub.com",       // PLACEHOLDER
  phone: "+92 300 0000000",                // PLACEHOLDER
  whatsapp: "923000000000",                // PLACEHOLDER (digits only)
  address: "Online classes — available across Pakistan and abroad",
  hours: "Mon – Sat, 9:00 AM – 9:00 PM (PKT)",
  // Supabase project that stores form submissions. The publishable key is meant to be public:
  // database security rules only let visitors add submissions, never read them.
  supabase: {
    url: "https://gyhzohizsifqhpfsoimg.supabase.co",
    key: "sb_publishable_-bOAowD0SdtG9M1Jk_s2ew_tYSkMRCs"
  },
  social: {
    facebook: "https://facebook.com/",     // PLACEHOLDER
    instagram: "https://instagram.com/",   // PLACEHOLDER
    youtube: "https://youtube.com/",       // PLACEHOLDER
    linkedin: "https://linkedin.com/",     // PLACEHOLDER
    whatsapp: "https://wa.me/923000000000" // PLACEHOLDER
  }
};

const CATEGORIES = [
  { id: "a-levels",   name: "A Levels",               page: "a-levels.html",   blurb: "Cambridge International AS & A Level tuition across sciences, mathematics, commerce and humanities." },
  { id: "o-levels",   name: "O Levels & IGCSE",       page: "o-levels.html",   blurb: "Subject-wise Cambridge O Level and IGCSE tuition with past-paper practice." },
  { id: "matric",     name: "Matric",                 page: "fsc-matric.html", blurb: "Grades 9 and 10 board preparation for Science and Computer groups." },
  { id: "fsc",        name: "FSc / ICS",              page: "fsc-matric.html", blurb: "Intermediate Pre-Medical, Pre-Engineering and ICS for Part I and Part II." },
  { id: "university", name: "University Preparation", page: "courses.html?category=university", blurb: "Entry test preparation for medical, engineering and business universities." },
  { id: "junior",     name: "Junior Classes",         page: "courses.html?category=junior",     blurb: "Strong foundations for Grades 1–8 in English, Mathematics, Science and Urdu." },
  { id: "skills",     name: "Skills Development",     page: "courses.html?category=skills",     blurb: "Computer and digital skills for school, university and work." }
];

/* PLACEHOLDER teachers — replace names and bios with your real faculty. */
const TEACHERS = [
  { id: "t1", name: "Ms. Ayesha Rahman",  subjects: "Mathematics & Further Mathematics", bio: "Cambridge mathematics specialist with a focus on problem-solving and exam technique." },
  { id: "t2", name: "Mr. Hamza Siddiqui", subjects: "Physics",                            bio: "Makes physics intuitive through experiments, visuals and structured past-paper practice." },
  { id: "t3", name: "Ms. Fatima Noor",    subjects: "Chemistry",                          bio: "Builds strong conceptual understanding of organic, inorganic and physical chemistry." },
  { id: "t4", name: "Dr. Sana Malik",     subjects: "Biology & Psychology",               bio: "Brings a life-sciences background to biology and psychology teaching." },
  { id: "t5", name: "Mr. Usman Tariq",    subjects: "Computer Science & ICT",             bio: "Software developer and educator teaching programming, theory and digital skills." },
  { id: "t6", name: "Ms. Mahnoor Ali",    subjects: "Business, Economics & Accounting",   bio: "Commerce educator connecting theory to real business case studies." },
  { id: "t7", name: "Ms. Zainab Haider",  subjects: "English, Sociology & Law",           bio: "Helps students write with clarity and argue with confidence." },
  { id: "t8", name: "Mr. Bilal Ahmed",    subjects: "Islamiyat, Pakistan Studies & Urdu", bio: "Teaches history, religion and language with structured answer-writing practice." },
  { id: "t9", name: "Ms. Hira Saleem",    subjects: "Junior Classes (Grades 1–8)",        bio: "Primary and middle-school educator focused on confident, curious learners." }
];

/* PLACEHOLDER directors */
const DIRECTORS = [
  { name: "Director Name", role: "Founder & Director", bio: "Leads AEH Education Hub's vision of accessible, high-quality learning for every student." },
  { name: "Director Name", role: "Academic Director",  bio: "Oversees curriculum, teacher development and student progress across all programmes." }
];

/* PLACEHOLDER testimonials */
const TESTIMONIALS = [
  { name: "A Level Student", course: "A Level Mathematics", text: "The structured lessons and past-paper practice helped me improve my grade and my confidence." },
  { name: "O Level Student", course: "O Level Chemistry",   text: "Concepts I struggled with for months finally made sense. The teachers are patient and always available." },
  { name: "Parent",          course: "Junior Classes",      text: "My child looks forward to every class. We have seen real progress in reading and maths." }
];

/* PLACEHOLDER workshops */
const WORKSHOPS = [
  { id: "w1", title: "Exam Techniques for Cambridge Papers", date: "2027-01-16", time: "5:00 PM – 7:00 PM", mode: "Online (Zoom)", fee: "Free", audience: "O & A Level students", text: "Learn how examiners mark, how to manage time and how to answer command words." },
  { id: "w2", title: "Introduction to Python Programming",   date: "2027-01-23", time: "4:00 PM – 6:00 PM", mode: "Online (Zoom)", fee: "PKR 1,500", audience: "Grade 8 and above", text: "Write your first programs and build a small project in a hands-on session." },
  { id: "w3", title: "MDCAT & ECAT Strategy Session",         date: "2027-02-06", time: "6:00 PM – 8:00 PM", mode: "Online (Zoom)", fee: "Free", audience: "FSc and A Level students", text: "A plan for entry-test preparation: syllabus coverage, mock tests and revision." },
  { id: "w4", title: "Professional Development for Teachers", date: "2027-02-20", time: "11:00 AM – 1:00 PM", mode: "Online (Zoom)", fee: "PKR 2,000", audience: "Teachers and educators", text: "Engaging online classrooms, assessment for learning and student-centred teaching." }
];

/* ---------- Courses ---------- */
// [subject, code, teacherId]
const A_LEVEL = [
  ["Physics", "9702", "t2"], ["Chemistry", "9701", "t3"], ["Biology", "9700", "t4"],
  ["Mathematics", "9709", "t1"], ["Further Mathematics", "9231", "t1"], ["Computer Science", "9618", "t5"],
  ["Business", "9609", "t6"], ["Economics", "9708", "t6"], ["Accounting", "9706", "t6"],
  ["Psychology", "9990", "t4"], ["Sociology", "9699", "t7"], ["Law", "9084", "t7"]
];
const O_LEVEL = [
  ["English Language", "1123", "t7"], ["Mathematics (D) & IGCSE", "4024", "t1"], ["Islamiyat", "2058", "t8"],
  ["Pakistan Studies", "2059", "t8"], ["Biology", "5090", "t4"], ["Chemistry", "5070", "t3"],
  ["Physics", "5054", "t2"], ["Environmental Management", "5014", "t4"], ["Computer Science", "2210", "t5"],
  ["Information and Communication Technology (ICT)", "0417", "t5"], ["Business Studies", "7115", "t6"],
  ["Economics", "2281", "t6"], ["Accounting", "7707", "t6"], ["Additional Mathematics", "4037", "t1"],
  ["Travel & Tourism", "7096", "t6"]
];
const MATRIC = [
  ["Physics", "t2"], ["Chemistry", "t3"], ["Biology", "t4"], ["Mathematics", "t1"],
  ["Computer Science", "t5"], ["English", "t7"], ["Urdu", "t8"], ["Islamiyat", "t8"], ["Pakistan Studies", "t8"]
];
const FSC = {
  "Pre-Engineering": [["Physics", "t2"], ["Chemistry", "t3"], ["Mathematics", "t1"]],
  "Pre-Medical":     [["Physics", "t2"], ["Chemistry", "t3"], ["Biology", "t4"]],
  "ICS":             [["Computer Science", "t5"], ["Mathematics", "t1"], ["Physics", "t2"], ["Statistics", "t1"], ["Economics", "t6"]]
};
const UNIVERSITY = [
  ["MDCAT Preparation", "Medical entry test", "t4"], ["ECAT Preparation", "Engineering entry test", "t2"],
  ["NUST NET Preparation", "NUST entry test", "t1"], ["SAT Preparation", "SAT Math & Reading", "t1"],
  ["Business School Entry Tests", "LUMS / IBA aptitude", "t6"]
];
const JUNIOR = [
  ["Primary Classes", "Grades 1–5", "English, Mathematics, Science, Urdu"],
  ["Middle School Classes", "Grades 6–8", "English, Mathematics, Science, Urdu, Computer"]
];
const SKILLS = [
  ["Computer Fundamentals", "Computer basics"], ["Microsoft Office Essentials", "Word, Excel, PowerPoint"],
  ["Graphic Design with Canva", "Digital design"], ["Web Development Basics", "HTML, CSS, JavaScript"],
  ["Python Programming", "Programming"], ["Digital Marketing", "Social media & marketing"]
];

function slug(s) { return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

const DEFAULTS = {
  "a-levels":   { level: "AS & A Level", duration: "2 years (AS + A2) or 1 year per stage", schedule: "3 classes per week, 1.5 hours each", fee: "PKR 12,000 / month", recorded: true },
  "o-levels":   { level: "O Level / IGCSE", duration: "2 years (or 1-year crash course)", schedule: "3 classes per week, 1 hour each", fee: "PKR 9,000 / month", recorded: true },
  "matric":     { level: "Grades 9 & 10", duration: "Academic year (Part I & II)", schedule: "3 classes per week, 1 hour each", fee: "PKR 6,000 / month", recorded: true },
  "fsc":        { level: "FSc Part I & II", duration: "Academic year (Part I & II)", schedule: "3 classes per week, 1.5 hours each", fee: "PKR 7,500 / month", recorded: true },
  "university": { level: "Entry test", duration: "3 months", schedule: "5 classes per week, 2 hours each", fee: "PKR 15,000 / month", recorded: true },
  "junior":     { level: "Grades 1–8", duration: "Academic year", schedule: "5 classes per week, 1 hour each", fee: "PKR 5,000 / month", recorded: false },
  "skills":     { level: "All ages (Grade 6+)", duration: "8 weeks", schedule: "2 classes per week, 1.5 hours each", fee: "PKR 8,000 / course", recorded: true }
};

function makeCourse(o) {
  const d = DEFAULTS[o.category];
  const exam = o.category === "a-levels" || o.category === "o-levels";
  return Object.assign({
    id: slug(o.name),
    classLevel: d.level, duration: d.duration, schedule: d.schedule, fee: d.fee, recorded: d.recorded,
    description: `${o.name} at AEH Education Hub covers the complete ${o.code ? "Cambridge " + o.code + " " : ""}syllabus through live interactive classes, topic-wise notes and regular assessments, taught by an experienced ${o.subject} teacher.`,
    syllabus: exam
      ? ["Complete syllabus coverage, topic by topic", "Topical past papers with mark schemes", "Command words and examiner expectations", "Timed mock examinations", "Final revision and exam strategy"]
      : ["Core concepts of every chapter", "Textbook and board-pattern exercises", "Weekly tests and feedback", "Revision of key topics", "Full-length practice papers"],
    objectives: [`Build a clear understanding of ${o.subject} concepts`, "Develop exam technique and time management", "Improve accuracy through regular practice", "Gain confidence to achieve top grades"],
    resources: ["Live online classes", "Topic-wise notes (PDF)", exam ? "Past papers & mark schemes" : "Practice worksheets", "Monthly progress reports", "Doubt-clearing sessions"]
  }, o);
}

const COURSES = [
  ...A_LEVEL.map(([s, c, t]) => makeCourse({ category: "a-levels", subject: s, code: c, teacher: t, name: `A Level ${s} (${c})` })),
  ...O_LEVEL.map(([s, c, t]) => makeCourse({ category: "o-levels", subject: s, code: c, teacher: t, name: `O Level ${s} (${c})` })),
  ...MATRIC.map(([s, t]) => makeCourse({ category: "matric", subject: s, teacher: t, name: `Matric ${s}`, group: "" })),
  ...Object.entries(FSC).flatMap(([g, list]) => list.map(([s, t]) => makeCourse({ category: "fsc", group: g, subject: s, teacher: t, name: `FSc ${g} — ${s}`, classLevel: `FSc ${g} (Part I & II)` }))),
  ...UNIVERSITY.map(([n, s, t]) => makeCourse({ category: "university", subject: s, teacher: t, name: n })),
  ...JUNIOR.map(([n, g, s]) => makeCourse({ category: "junior", subject: s, teacher: "t9", name: n, classLevel: g })),
  ...SKILLS.map(([n, s]) => makeCourse({ category: "skills", subject: s, teacher: "t5", name: n,
    syllabus: ["Getting started and setup", "Core tools and techniques", "Guided hands-on exercises", "Mini project", "Final project and certificate"],
    resources: ["Live online classes", "Recorded lectures", "Practice files", "Certificate of completion"] }))
];

const FEATURED_IDS = ["a-level-mathematics-9709", "a-level-physics-9702", "o-level-chemistry-5070", "fsc-pre-medical-biology", "mdcat-preparation", "python-programming"];
