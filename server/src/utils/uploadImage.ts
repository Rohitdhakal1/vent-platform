import { cloudinary } from "../config/cloudinary";
import { AppError } from "./AppError";

export const uploadImage = (
  buffer: Buffer,
  folder = "event-platform"
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          return reject(
            new AppError(error?.message || "Image upload failed", 500)
          );
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
};
