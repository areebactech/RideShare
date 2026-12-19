import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_REGEX = /^[A-Za-z0-9-]{3,30}$/;
const PHONE_REGEX = /^[0-9+\-\s]{10,15}$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    universityEmail: {
      type: String,
      required: [true, 'University email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please enter a valid university email address'],
    },
    studentOrStaffId: {
      type: String,
      required: [true, 'Student or Staff ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        ID_REGEX,
        'Student/Staff ID must be 3-30 characters (letters, numbers, or hyphens)',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['passenger', 'driver', 'both'],
        message: 'Role must be passenger, driver, or both',
      },
      required: [true, 'Role is required'],
      default: 'passenger',
    },
    contact: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      match: [PHONE_REGEX, 'Please enter a valid contact number (10-15 digits)'],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
