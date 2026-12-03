import mongoose, { Schema, Document, Model } from "mongoose";
import { CourseId, DEFAULT_COURSE_ID } from "@/lib/courses";

export interface IModuleConfig extends Document {
  course: CourseId;
  modul: number; // Nomor Paket Soal (1, 2, 3, ...)
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

const ModuleConfigSchema = new Schema<IModuleConfig>(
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
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

ModuleConfigSchema.index({ course: 1, modul: 1 }, { unique: true });

export const ModuleConfig: Model<IModuleConfig> =
  mongoose.models.ModuleConfig ||
  mongoose.model<IModuleConfig>("ModuleConfig", ModuleConfigSchema);

export default ModuleConfig;
