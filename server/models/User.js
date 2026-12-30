import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    city: { type: String, default: 'Mumbai' },
    phone: { type: String, default: '9820144510' },
    role: { type: String, default: 'Personal Diary' },
    av: { type: String, default: 'av-purple' },
    prefs: {
      compactInr: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    city: this.city,
    phone: this.phone,
    role: this.role,
    av: this.av,
    prefs: this.prefs || { compactInr: false },
  };
};

export default mongoose.model('User', userSchema);
