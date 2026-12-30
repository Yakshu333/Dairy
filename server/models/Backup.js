import mongoose from 'mongoose';

const backupSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    label: { type: String, required: true },
    counts: { type: String, required: true },
    data: {
      expenses: { type: Array, default: [] },
      items: { type: Array, default: [] },
      entries: { type: Array, default: [] },
    },
  },
  { timestamps: true }
);

backupSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Backup', backupSchema);
