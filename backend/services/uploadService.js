import { cloudinary, configureCloudinary } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';

export const uploadBufferToCloudinary = (buffer, options = {}) => {
  const ready = configureCloudinary();
  if (!ready) {
    throw new ApiError(503, 'Cloudinary file storage is not configured on the server');
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'athenaeum-lms',
        resource_type: options.resourceType || 'auto',
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(502, `Cloud storage upload failed: ${error.message}`));
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId || !configureCloudinary()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (_err) {
    // Non-fatal cleanup error
  }
};
