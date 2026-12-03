import mongoose, { Schema, Document, Model } from "mongoose";
import { CourseId } from "@/lib/courses";

export interface ISpinBag extends Document {
  course: CourseId;
  modul: number;
  remaining: number[];
  recentHistory: number[];
  updatedAt: Date;
}

const SpinBagSchema = new Schema<ISpinBag>(
  {
    course: {
      type: String,
      enum: ["logika-digital", "sistem-mikroprosesor"],
      required: true,
      index: true,
    },
    modul: {
      type: Number,
      required: true,
      min: 1,
    },
    remaining: {
      type: [Number],
      default: [],
    },
    recentHistory: {
      type: [Number],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

SpinBagSchema.index({ course: 1, modul: 1 }, { unique: true });

export const SpinBag: Model<ISpinBag> =
  mongoose.models.SpinBag || mongoose.model<ISpinBag>("SpinBag", SpinBagSchema);

export default SpinBag;
