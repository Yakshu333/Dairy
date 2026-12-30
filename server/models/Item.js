import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['task', 'goal'], default: 'task' },
    title: { type: String, required: true, trim: true },
    dueDate: { type: String, required: true }, // YYYY-MM-DD
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    completed: { type: Boolean, default: false },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

itemSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Item', itemSchema);
