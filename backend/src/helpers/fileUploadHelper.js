const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

const bufferToStream = (buffer) => {
  const readable = new Readable();
  readable._read = () => {};
  readable.push(buffer);
  readable.push(null);
  return readable;
};

// Auto-detect resource_type from mimetype
const getResourceType = (mimetype) => {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  return "raw"; // for docs, pdfs, zips, etc.
};

const uploadToCloudinary = (buffer, mimetype, folder = "uploads", resourceType) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType || getResourceType(mimetype),
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    bufferToStream(buffer).pipe(stream);
  });
};

const uploadMultipleToCloudinary = async (files, folder = "uploads") => {
  const uploadResults = [];

  for (const file of files) {
    const resourceType = getResourceType(file.mimetype);
    const result = await uploadToCloudinary(file.buffer, file.mimetype, folder, resourceType);
    uploadResults.push({
      url: result.secure_url,
      public_id: result.public_id,
      resource_type: result.resource_type,
    });
  }

  return uploadResults;
};


const deleteFromCloudinary = ({ public_id, resource_type = "image" }) => { 
  
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(
      public_id,
      { resource_type },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
  });
};

const generateUploadSignature = (folder) => {
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder };
  const signature = cloudinary.utils.api_sign_request(
    params,
    process.env.CLOUDINARY_API_SECRET,
  );

  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder,
  };
};

module.exports = {
  uploadToCloudinary,
  uploadMultipleToCloudinary,
  deleteFromCloudinary,
  generateUploadSignature,
};
