import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';

await connectDB();

const user = await User.create({ name: 'Test User', email: 'test@example.com', password: 'secret123' });
console.log('Created user:', user.toJSON());

const issue = await Issue.create({
  title: 'Printer not working',
  description: 'Office printer shows offline',
  category: 'Hardware',
  createdBy: user._id,
});

const found = await Issue.findById(issue._id).populate('createdBy', 'name email');
console.log('Issue with populated reporter:', found.toJSON());

const stored = await User.findById(user._id).select('+password');
console.log('Stored password is hashed:', stored.password.startsWith('$2'));

try {
  await Issue.create({ description: 'no title', createdBy: user._id });
} catch (err) {
  console.log('Validation works:', err.errors.title.message);
}

await Issue.deleteMany({ createdBy: user._id });
await User.deleteOne({ _id: user._id });
console.log('Cleaned up test data');

await mongoose.disconnect();