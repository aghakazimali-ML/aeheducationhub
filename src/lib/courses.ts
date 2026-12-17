// Data access for the course catalogue. Pages call these functions, never the content file directly,
// so moving courses into the database later only changes this module.
import { CATEGORIES, COURSES, FEATURED_IDS, type CategoryId, type Course } from "@/content/courses";
import { teacherById } from "@/content/people";

export type { Course, Category, CategoryId } from "@/content/courses";
export { CATEGORIES };

export const getCourses = () => COURSES;
export const getCourse = (id: string) => COURSES.find((c) => c.id === id);
export const getCategory = (id: string) => CATEGORIES.find((c) => c.id === id);
export const getCoursesIn = (...cats: CategoryId[]) => COURSES.filter((c) => cats.includes(c.category));
export const getFeaturedCourses = () => FEATURED_IDS.map(getCourse).filter((c): c is Course => !!c);
export const courseName = (id: string) => getCourse(id)?.name ?? id;
export const teacherName = (c: Course) => teacherById(c.teacher).name;
export const getCoursesByTeacher = (id: string) => COURSES.filter((c) => c.teacher === id);
