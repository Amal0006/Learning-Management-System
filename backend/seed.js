import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { User, Category } from './models/index.js';

dotenv.config();

const seed = async () => {
  await connectDB(process.env.MONGODB_URI);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@athenaeum.edu';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'System Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      status: 'active',
    });
    console.log(`Created admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const defaultCategories = [
    { name: 'Computer Science', slug: 'computer-science', description: 'Algorithms, systems, and software engineering' },
    { name: 'Mathematics', slug: 'mathematics', description: 'Calculus, linear algebra, and discrete math' },
    { name: 'Natural Sciences', slug: 'natural-sciences', description: 'Physics, chemistry, and biology' },
    { name: 'Humanities', slug: 'humanities', description: 'History, philosophy, and literature' },
  ];

  for (const cat of defaultCategories) {
    await Category.findOneAndUpdate({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
  console.log('Default categories ensured.');
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
