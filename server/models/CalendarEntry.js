import mongoose from 'mongoose';

const calendarEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    kind: { type: String, enum: ['Note', 'Event', 'Reminder'], default: 'Note' },
    title: { type: String, required: true, trim: true },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

calendarEntrySchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('CalendarEntry', calendarEntrySchema);
