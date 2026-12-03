export type CourseId = "logika-digital" | "sistem-mikroprosesor";

export interface CourseDefinition {
  id: CourseId;
  code: string;
  name: string;
  shortName: string;
  description: string;
  defaultPackages: { modul: number; title: string }[];
}

export const COURSES: CourseDefinition[] = [
  {
    id: "logika-digital",
    code: "LD",
    name: "Logika Digital",
    shortName: "Logika Digital",
    description: "Gerbang logika, Aljabar Boolean, K-Map, rangkaian kombinasional, flip-flop, dan counter.",
    defaultPackages: [
      { modul: 1, title: "Gerbang Logika & Aljabar Boolean" },
      { modul: 2, title: "Penyederhanaan Peta Karnaugh (K-Map)" },
      { modul: 3, title: "Rangkaian Kombinasional (Adder & MUX)" },
      { modul: 4, title: "Flip-Flop, Latch & Register" },
      { modul: 5, title: "Counter Sinkron & Asinkron" },
    ],
  },
  {
    id: "sistem-mikroprosesor",
    code: "SM",
    name: "Sistem Mikroprosesor",
    shortName: "Sistem Mikroprosesor",
    description: "Arsitektur mikroprosesor, bahasa assembly, I/O device, 7-segment, addressing mode, dan timer.",
    defaultPackages: [
      { modul: 1, title: "I/O DEVICE" },
      { modul: 2, title: "7 SEGMENT" },
      { modul: 3, title: "ADDRESSING MODE" },
      { modul: 4, title: "JAM & TIMER" },
      { modul: 5, title: "INTERUPSI & SERIAL" },
    ],
  },
];

export const DEFAULT_COURSE_ID: CourseId = "sistem-mikroprosesor";

export function isValidCourseId(value: string | null | undefined): value is CourseId {
  return value === "logika-digital" || value === "sistem-mikroprosesor";
}

export function normalizeCourseId(value: string | null | undefined): CourseId {
  if (isValidCourseId(value)) return value;
  return DEFAULT_COURSE_ID;
}

export function getCourseById(courseId: string | null | undefined): CourseDefinition {
  const normalized = normalizeCourseId(courseId);
  return COURSES.find((c) => c.id === normalized) || COURSES[1];
}

/**
 * Helper filter MongoDB agar data lama yang belum memiliki field `course`
 * tetap terbaca di bawah mata kuliah Sistem Mikroprosesor.
 */
export function buildCourseMongoFilter(courseId: CourseId) {
  if (courseId === "sistem-mikroprosesor") {
    return {
      $or: [
        { course: "sistem-mikroprosesor" },
        { course: { $exists: false } },
        { course: null },
      ],
    };
  }
  return { course: courseId };
}
