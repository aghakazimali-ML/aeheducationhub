// Course catalogue, taken from the AEH Education Hub Canva site (plus the extra Cambridge subjects and
// Skills Development courses from the original brief). Pages read it through src/lib/courses.ts, so it
// can later move into a database table without changing any page.
export type CategoryId = "a-levels" | "o-levels" | "matric" | "fsc" | "entry-test" | "grade-1-8" | "skills";

export type Category = { id: CategoryId; name: string; short: string; href: string; icon: IconName; blurb: string; board: string };
export type IconName = "book" | "cap" | "books" | "flask" | "clipboard" | "pencil" | "laptop";

export type Course = {
  id: string;
  category: CategoryId;
  name: string;
  subject: string;
  board: string;
  level: string;
  code?: string;
  group?: string;
  teacher: string; // teacher id from people.ts, "" when not yet assigned
  duration: string;
  fee: string;
  description: string;
  outline: string[];
  includes: string[];
};

export const FEE_TBC = "Fee to be confirmed";

export const CATEGORIES: Category[] = [
  { id: "a-levels", name: "A Levels", short: "Cambridge AS & A2 subjects", href: "/a-levels", icon: "book", board: "Cambridge International AS & A Level", blurb: "Cambridge International AS & A Level tuition across sciences, mathematics, commerce and humanities." },
  { id: "o-levels", name: "O Levels", short: "IGCSE & O Level subjects", href: "/o-levels", icon: "cap", board: "Cambridge IGCSE / O Level", blurb: "Subject-wise Cambridge O Level and IGCSE tuition with past-paper practice." },
  { id: "matric", name: "Matric", short: "9th & 10th class subjects", href: "/fsc-matric#matric", icon: "books", board: "Punjab Board", blurb: "9th and 10th class board preparation with chapter tests and past papers." },
  { id: "fsc", name: "FSC", short: "Pre-Medical & Pre-Engineering", href: "/fsc-matric#fsc", icon: "flask", board: "Punjab Board (FBISE)", blurb: "FSC Part 1 & 2 for Pre-Medical and Pre-Engineering students." },
  { id: "entry-test", name: "University Entry Test", short: "ECAT · MDCAT preparation", href: "/courses?category=entry-test", icon: "clipboard", board: "University Entry Tests", blurb: "Focused practice, mock tests and strategy for ECAT and MDCAT." },
  { id: "grade-1-8", name: "Grade 1–8", short: "All subjects", href: "/courses?category=grade-1-8", icon: "pencil", board: "AEH Curriculum", blurb: "Strong foundations for Grade 1 to 8 in every subject, in a warm and encouraging space." },
  { id: "skills", name: "Skills Development", short: "Computer & digital skills", href: "/courses?category=skills", icon: "laptop", board: "AEH Skills Programme", blurb: "Computer and digital skills for school, university and work." },
];

const M = "mobina-usman", A = "alishba-kashif", H = "hoor-mehtab", Z = "zainab-ali";

// [subject, code, teacher, description?]
type Row = [string, string?, string?, string?];

const A_LEVEL: Row[] = [
  ["Mathematics", "9709", M, "A complete, structured journey through Pure Mathematics, Statistics and Mechanics with recorded lectures, live support and exam-style practice."],
  ["Physics", "9702", A, "Mechanics, waves, electricity and modern physics with practical-skills guidance."],
  ["Further Mathematics", "9231"], ["Chemistry", "9701"], ["Biology", "9700"], ["Economics", "9708"],
  ["Business Studies", "9609", A], ["Accounting", "9706"], ["Computer Science", "9618"], ["English Language", "9093"],
  ["Psychology", "9990", H], ["Sociology", "9699"], ["Law", "9084"],
];
const O_LEVEL: Row[] = [
  ["Chemistry", "5070", A, "Atoms, bonding, reactions and organic chemistry explained step by step."],
  ["Mathematics", "4024", M, "Number, algebra, geometry and statistics for confident O Level results."],
  ["English", "1123"], ["Urdu"], ["Pakistan Studies", "2059", A], ["Islamiyat", "2058", A], ["Physics", "5054"],
  ["Biology", "5090"], ["Computer Science", "2210"], ["Economics", "2281"], ["Business Studies", "7115"], ["Accounting", "7707"],
  ["ICT", "0417", A], ["Additional Mathematics", "4037"], ["Environmental Management", "5014"], ["Travel & Tourism", "7096"],
];
const MATRIC: Row[] = [
  ["Biology", "BIO-9/10", H, "Board-focused biology with diagrams, mnemonics and chapter tests."],
  ["English"], ["Urdu"], ["Mathematics"], ["Physics"], ["Chemistry"], ["Islamiyat"], ["Pakistan Studies"], ["Computer Science"],
];
const FSC: Row[] = [
  ["Pre-Medical Biology", "FSC-BIO", H, "In-depth biology for FSC and MDCAT foundations."],
  ["Pre-Engineering Mathematics", "FSC-MATH", M, "Calculus, algebra and trigonometry for FSC and ECAT."],
  ["Physics"], ["Chemistry"], ["English"], ["Urdu"], ["Islamiyat"], ["Pakistan Studies"], ["Computer Science"],
];
const ENTRY: Row[] = [
  ["ECAT & MDCAT Preparation", "ENTRY-01", A, "Focused practice, mock tests and strategy for university entry exams."],
  ["MDCAT Preparation"],
];
const GRADE: Row[] = [
  ["English", "ENG-1-8", Z, "Phonics, reading, writing and speaking in a warm, encouraging space."],
  ["Mathematics", "MATH-1-8", Z, "Number sense, problem solving and mental maths made friendly."],
  ["Urdu"], ["Science"], ["Islamiyat"], ["Pakistan Studies"], ["Computer Science"],
];
const SKILLS: Row[] = [
  ["Computer Fundamentals", undefined, undefined, "Computer basics, files, the internet and staying safe online."],
  ["Microsoft Office Essentials", undefined, undefined, "Word, Excel and PowerPoint for school, university and work."],
  ["Graphic Design with Canva", undefined, undefined, "Design posters, social posts and presentations with Canva."],
  ["Web Development Basics", undefined, undefined, "Build your first web pages with HTML, CSS and JavaScript."],
  ["Python Programming", undefined, undefined, "Learn to code with Python through small, practical projects."],
  ["Digital Marketing", undefined, undefined, "Social media, content and marketing skills for the digital world."],
];

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const LEVEL: Record<CategoryId, { level: string; duration: string }> = {
  "a-levels": { level: "AS & A2", duration: "2 years" },
  "o-levels": { level: "O Level", duration: "2 years" },
  matric: { level: "Matric (9th & 10th)", duration: "2 years" },
  fsc: { level: "FSC Part 1 & 2", duration: "2 years" },
  "entry-test": { level: "Post-FSC", duration: "6 months" },
  "grade-1-8": { level: "Grade 1–8", duration: "Ongoing" },
  skills: { level: "Grade 6 and above", duration: "8 weeks" },
};
// Durations the Canva site sets for individual subjects.
const DURATION: Record<string, string> = {
  "a-levels-mathematics": "12 months", "a-levels-physics": "12 months", "o-levels-chemistry": "10 months",
  "o-levels-mathematics": "10 months", "matric-biology": "9 months", "fsc-pre-medical-biology": "12 months",
  "fsc-pre-engineering-mathematics": "12 months",
};

const OUTLINE: Record<"cambridge" | "board" | "entry" | "junior" | "skills", string[]> = {
  cambridge: ["Complete syllabus, topic by topic", "Topical past papers with mark schemes", "Command words and examiner expectations", "Timed mock examinations", "Final revision and exam strategy"],
  board: ["Every chapter of the board syllabus", "Textbook and board-pattern exercises", "Weekly chapter tests with feedback", "Past papers and guess papers", "Full-length practice papers before the exam"],
  entry: ["Complete entry-test syllabus", "Topic-wise MCQ practice", "Timed mock tests with analysis", "Shortcuts and test-taking strategy", "Final revision before the test"],
  junior: ["Concepts explained with examples and play", "Reading, writing and practice worksheets", "Regular quizzes and feedback", "Homework support", "Progress updates for parents"],
  skills: ["Getting started and setup", "Core tools and techniques", "Guided hands-on exercises", "Mini project", "Final project and certificate"],
};
const outlineFor = (c: CategoryId) =>
  c === "a-levels" || c === "o-levels" ? OUTLINE.cambridge : c === "entry-test" ? OUTLINE.entry : c === "grade-1-8" ? OUTLINE.junior : c === "skills" ? OUTLINE.skills : OUTLINE.board;

const INCLUDES = ["Live online classes on Google Meet", "Recorded lectures", "Notes and learning resources", "Past papers and model answers", "Live class support"];

function build(category: CategoryId, rows: Row[], prefix: string): Course[] {
  const cat = CATEGORIES.find((c) => c.id === category)!;
  return rows.map(([subject, code, teacher = "", description]) => {
    const name = prefix ? `${prefix} ${subject}` : subject;
    const id = slugify(name);
    return {
      id, category, name, subject, board: cat.board, code, teacher,
      level: LEVEL[category].level, duration: DURATION[id] ?? LEVEL[category].duration, fee: FEE_TBC,
      description: description ?? `Recorded lectures, notes and past papers for ${subject}, with live class support.`,
      outline: outlineFor(category),
      includes: category === "skills" ? ["Live online classes on Google Meet", "Practice files", "Mini projects", "Certificate of completion"] : INCLUDES,
      group: category === "fsc" ? (subject.startsWith("Pre-Medical") ? "Pre-Medical" : subject.startsWith("Pre-Engineering") ? "Pre-Engineering" : "Both groups") : undefined,
    };
  });
}

export const COURSES: Course[] = [
  ...build("a-levels", A_LEVEL, "A Levels"),
  ...build("o-levels", O_LEVEL, "O Levels"),
  ...build("matric", MATRIC, "Matric"),
  ...build("fsc", FSC, "FSC"),
  ...build("entry-test", ENTRY, ""),
  ...build("grade-1-8", GRADE, "Grade 1–8"),
  ...build("skills", SKILLS, ""),
];

export const FEATURED_IDS = ["a-levels-mathematics", "a-levels-physics", "o-levels-chemistry", "o-levels-mathematics", "fsc-pre-medical-biology", "ecat-and-mdcat-preparation"];
