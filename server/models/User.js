import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, default: '' },
    picture: { type: String, default: '' },
    city: { type: String, default: 'Mumbai' },
    phone: { type: String, default: '' },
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
    authProvider: this.authProvider || 'local',
    picture: this.picture || '',
    city: this.city,
    role: this.role,
    av: this.av,
    prefs: this.prefs || { compactInr: false },
  };
};

export default mongoose.model('User', userSchema);
