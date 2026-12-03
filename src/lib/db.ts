import mongoose from "mongoose";
import { COURSES, CourseId, DEFAULT_COURSE_ID } from "./courses";
import { STARTER_QUESTIONS } from "./starterQuestions";

const MONGODB_URI = process.env.MONGODB_URI;

export const DEFAULT_EVALUATORS = ["NS", "AM", "IP", "RS", "DM", "MM", "FT"];
export const DEFAULT_PRODI_LIST = ["Teknik Elektro", "Teknik Komputer"];
export const DEFAULT_TAHUN_LIST = ["2025", "2026"];
export const DEFAULT_ACTIVE_PRODI = "Teknik Elektro";
export const DEFAULT_ACTIVE_TAHUN = "2026";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  migrated?: boolean;
  lastError?: string | null;
}

declare global {
  var mongoose: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongoose || {
  conn: null,
  promise: null,
  migrated: false,
  lastError: null,
};

if (!global.mongoose) {
  global.mongoose = cached;
}

export function getLastDbError(): string | null {
  return cached.lastError || null;
}

async function migrateLegacySingleCourseData(mongooseInstance: typeof mongoose) {
  if (cached.migrated) return;
  cached.migrated = true;

  try {
    const db = mongooseInstance.connection.db;
    if (!db) return;

    const collections = ["moduleconfigs", "questions", "submissions"];
    for (const colName of collections) {
      try {
        await db.collection(colName).updateMany(
          { $or: [{ course: { $exists: false } }, { course: null }, { course: "" }] },
          { $set: { course: DEFAULT_COURSE_ID } }
        );
      } catch {
        // Koleksi mungkin belum ada
      }
    }

    // Backfill data nilai lama agar otomatis terhubung ke Teknik Elektro 2026
    try {
      await db.collection("submissions").updateMany(
        { $or: [{ prodi: { $exists: false } }, { prodi: null }, { prodi: "" }] },
        { $set: { prodi: DEFAULT_ACTIVE_PRODI } }
      );
      await db.collection("submissions").updateMany(
        { $or: [{ tahun: { $exists: false } }, { tahun: null }, { tahun: "" }] },
        { $set: { tahun: DEFAULT_ACTIVE_TAHUN } }
      );
    } catch {
      // Abaikan jika koleksi submissions belum ada
    }

    try {
      const modIndexes = await db.collection("moduleconfigs").indexes();
      for (const idx of modIndexes) {
        if (idx.name && idx.name !== "_id_" && idx.unique && idx.key && !("course" in idx.key)) {
          await db.collection("moduleconfigs").dropIndex(idx.name);
        }
      }
    } catch {
      // Abaikan
    }

    try {
      const qIndexes = await db.collection("questions").indexes();
      for (const idx of qIndexes) {
        if (idx.name && idx.name !== "_id_" && idx.unique && idx.key && !("course" in idx.key)) {
          await db.collection("questions").dropIndex(idx.name);
        }
      }
    } catch {
      // Abaikan
    }
  } catch (err) {
    console.warn("Legacy course migration note:", (err as Error).message);
  }
}

export async function connectToDatabase(): Promise<typeof mongoose | null> {
  if (!MONGODB_URI || MONGODB_URI.trim() === "" || MONGODB_URI.includes("sample.mongodb.net")) {
    cached.lastError = "MONGODB_URI belum terpasang pada environment Production.";
    return null;
  }

  if (cached.conn) {
    cached.lastError = null;
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then(async (mongooseInstance) => {
      console.log("Connected to MongoDB Atlas");
      cached.lastError = null;
      await migrateLegacySingleCourseData(mongooseInstance);
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
    cached.lastError = null;
  } catch (e) {
    cached.promise = null;
    const rawMsg = (e as Error).message || "Koneksi MongoDB gagal.";
    cached.lastError = rawMsg.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, "[MONGODB_URI]");
    console.warn("MongoDB connection fallback to in-memory:", cached.lastError);
    return null;
  }

  return cached.conn;
}

export interface LocalModuleEntry {
  course: CourseId;
  modul: number;
  title: string;
}

export interface LocalSpinBag {
  remaining: number[];
  recentHistory: number[];
}

export interface InMemoryStore {
  questions: Map<string, any>; // `${course}_${modul}_${number}`
  submissions: any[];
  modules: Map<string, LocalModuleEntry>; // `${course}_${modul}`
  activeCourse: CourseId;
  activeProdi: string;
  activeTahun: string;
  prodiList: string[];
  tahunList: string[];
  evaluators: string[];
  spinBags: Map<string, LocalSpinBag>; // `${course}_${modul}`
}

declare global {
  var __localMemoryStoreV4: InMemoryStore | undefined;
}

function createInitialLocalStore(): InMemoryStore {
  const modules = new Map<string, LocalModuleEntry>();
  COURSES.forEach((course) => {
    course.defaultPackages.forEach((pkg) => {
      modules.set(`${course.id}_${pkg.modul}`, {
        course: course.id,
        modul: pkg.modul,
        title: pkg.title,
      });
    });
  });

  const questions = new Map<string, any>();
  STARTER_QUESTIONS.forEach((q) => {
    questions.set(`${q.course}_${q.modul}_${q.number}`, {
      ...q,
      updatedAt: new Date(),
    });
  });

  return {
    questions,
    submissions: [],
    modules,
    activeCourse: DEFAULT_COURSE_ID,
    activeProdi: DEFAULT_ACTIVE_PRODI,
    activeTahun: DEFAULT_ACTIVE_TAHUN,
    prodiList: [...DEFAULT_PRODI_LIST],
    tahunList: [...DEFAULT_TAHUN_LIST],
    evaluators: [...DEFAULT_EVALUATORS],
    spinBags: new Map(),
  };
}

if (!global.__localMemoryStoreV4) {
  global.__localMemoryStoreV4 = createInitialLocalStore();
}

export const localStore = global.__localMemoryStoreV4;
