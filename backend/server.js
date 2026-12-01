import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { createApp } from './app.js';

const startServer = async () => {
  try {
    await connectDB(env.mongodbUri);
    console.log('MongoDB connected successfully');

    const cloudinaryReady = configureCloudinary();
    if (!cloudinaryReady) {
      console.warn('Cloudinary credentials not configured; file upload endpoints will return 503 until configured.');
    }

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`LMS API server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
