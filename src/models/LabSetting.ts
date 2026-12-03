import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILabSetting extends Document {
  key: string;
  value: any;
  updatedAt: Date;
}

const LabSettingSchema = new Schema<ILabSetting>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    value: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const LabSetting: Model<ILabSetting> =
  mongoose.models.LabSetting || mongoose.model<ILabSetting>("LabSetting", LabSettingSchema);

export default LabSetting;
