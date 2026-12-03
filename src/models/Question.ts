import mongoose, { Schema, Document, Model } from "mongoose";
import { CourseId, DEFAULT_COURSE_ID } from "@/lib/courses";

export interface IQuestion extends Document {
  course: CourseId;
  modul: number; // Nomor Paket Soal
  number: number; // Nomor Soal di dalam Paket
  title?: string;
  htmlContent: string;
  fontFamily: "Arial" | "Courier New" | string;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema<IQuestion>(
  {
    course: {
      type: String,
      enum: ["logika-digital", "sistem-mikroprosesor"],
      required: true,
      default: DEFAULT_COURSE_ID,
      index: true,
    },
    modul: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      index: true,
    },
    number: {
      type: Number,
      required: true,
      min: 1,
      index: true,
    },
    title: {
      type: String,
      default: "",
    },
    htmlContent: {
      type: String,
      required: true,
      default: "<p>Belum ada soal untuk nomor ini.</p>",
    },
    fontFamily: {
      type: String,
      enum: ["Arial", "Courier New", "sans-serif", "monospace"],
      default: "Arial",
    },
  },
  {
    timestamps: true,
  }
);

QuestionSchema.index({ course: 1, modul: 1, number: 1 }, { unique: true });

export const Question: Model<IQuestion> =
  mongoose.models.Question || mongoose.model<IQuestion>("Question", QuestionSchema);

export default Question;
