import { localStore } from "@/lib/db";
import Question from "@/models/Question";
import SpinBag from "@/models/SpinBag";
import { buildCourseMongoFilter, CourseId } from "@/lib/courses";

function normalizeQuestionTitle(title: string | undefined, nextNumber: number): string {
  const trimmed = (title || "").trim();
  if (!trimmed || /^Soal\s*#?\d*$/i.test(trimmed)) {
    return `Soal ${nextNumber}`;
  }
  return trimmed;
}

/**
 * Menjaga penomoran soal di dalam satu (course, modul) selalu berurutan 1..n tanpa celah.
 * Jika sudah berurutan 1..n, tidak melakukan penulisan apa pun ke database.
 */
export async function ensureSequentialQuestionNumbers(
  course: CourseId,
  modul: number,
  dbConnected: boolean
): Promise<any[]> {
  if (dbConnected) {
    const docs = await Question.find({
      ...buildCourseMongoFilter(course),
      modul,
    })
      .sort({ number: 1, _id: 1 })
      .lean();

    if (!docs || docs.length === 0) return [];

    const alreadySequential = docs.every((doc: any, idx: number) => doc.number === idx + 1);
    if (alreadySequential) return docs;

    const TEMP_OFFSET = 100000;

    // Fase 1: pindahkan sementara agar tidak bentrok dengan unique index (course, modul, number)
    await Question.bulkWrite(
      docs.map((doc: any, idx: number) => ({
        updateOne: {
          filter: { _id: doc._id },
          update: { $set: { number: TEMP_OFFSET + idx + 1 } },
        },
      }))
    );

    // Fase 2: tetapkan nomor berurutan 1..n
    await Question.bulkWrite(
      docs.map((doc: any, idx: number) => {
        const nextNum = idx + 1;
        return {
          updateOne: {
            filter: { _id: doc._id },
            update: {
              $set: {
                course,
                number: nextNum,
                title: normalizeQuestionTitle(doc.title, nextNum),
              },
            },
          },
        };
      })
    );

    await SpinBag.deleteOne({ course, modul });

    return Question.find({
      ...buildCourseMongoFilter(course),
      modul,
    })
      .sort({ number: 1 })
      .lean();
  }

  // Local fallback
  const prefix = `${course}_${modul}_`;
  const list: any[] = [];
  Array.from(localStore.questions.entries()).forEach(([key, val]) => {
    if (key.startsWith(prefix)) {
      list.push(val);
    }
  });
  list.sort((a, b) => a.number - b.number);

  if (list.length === 0) return [];

  const alreadySequential = list.every((item, idx) => item.number === idx + 1);
  if (alreadySequential) return list;

  Array.from(localStore.questions.keys()).forEach((key) => {
    if (key.startsWith(prefix)) {
      localStore.questions.delete(key);
    }
  });

  const renumbered = list.map((item, idx) => {
    const nextNum = idx + 1;
    const updated = {
      ...item,
      course,
      modul,
      number: nextNum,
      title: normalizeQuestionTitle(item.title, nextNum),
    };
    localStore.questions.set(`${prefix}${nextNum}`, updated);
    return updated;
  });

  localStore.spinBags.delete(`${course}_${modul}`);
  return renumbered;
}
