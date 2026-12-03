import mongoose, { Schema, Document, Model } from "mongoose";
import { CourseId, DEFAULT_COURSE_ID } from "@/lib/courses";

export interface ISubmission extends Document {
  course: CourseId;
  prodi?: string;
  tahun?: string;
  modul: number;
  npm: string;
  kelompok: string;
  questionNumber: number;
  questionSnapshot?: string;
  score: number;
  notes?: string;
  evaluator?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubmissionSchema = new Schema<ISubmission>(
  {
    course: {
      type: String,
      enum: ["logika-digital", "sistem-mikroprosesor"],
      required: true,
      default: DEFAULT_COURSE_ID,
      index: true,
    },
    prodi: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    tahun: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    modul: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      index: true,
    },
    npm: {
      type: String,
      required: [true, "NPM wajib diisi"],
      trim: true,
      index: true,
    },
    kelompok: {
      type: String,
      required: [true, "Kelompok wajib dipilih"],
      trim: true,
      index: true,
    },
    questionNumber: {
      type: Number,
      required: [true, "Nomor soal wajib ada"],
      min: 1,
      index: true,
    },
    questionSnapshot: {
      type: String,
      default: "",
    },
    score: {
      type: Number,
      required: [true, "Nilai wajib diisi"],
      min: 0,
      max: 100,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    evaluator: {
      type: String,
      default: "-",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

SubmissionSchema.index({ course: 1, prodi: 1, tahun: 1, modul: 1 });
SubmissionSchema.index({ createdAt: -1 });

export const Submission: Model<ISubmission> =
  mongoose.models.Submission || mongoose.model<ISubmission>("Submission", SubmissionSchema);

export default Submission;
