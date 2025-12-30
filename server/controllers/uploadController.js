"use strict";

const cloudinary = require("../configs/cloudinary");
const { Attachment } = require("../models");
const streamifier = require("streamifier");

/**
 * Fix filename encoding - decode from ISO-8859-1/latin1 to UTF-8
 * Multer/busboy may incorrectly encode UTF-8 filenames as latin1
 */
function fixFilenameEncoding(fileName) {
  if (!fileName) return fileName;
  
  try {
    // Method 1: Decode from latin1 to UTF-8
    const buffer = Buffer.from(fileName, 'latin1');
    const decoded = buffer.toString('utf8');
    
    if (decoded !== fileName) {
      // Validate decoded string is valid UTF-8
      try {
        Buffer.from(decoded, 'utf8').toString('utf8');
        return decoded;
      } catch (e) {
        // Method 2: Try binary encoding
        try {
          const binaryBuffer = Buffer.from(fileName, 'binary');
          const utf8Decoded = binaryBuffer.toString('utf8');
          if (utf8Decoded !== fileName && /[\u0080-\uFFFF]/.test(utf8Decoded)) {
            return utf8Decoded;
          }
        } catch (e2) {
          // Keep original if all methods fail
          console.warn('Failed to decode filename, using original:', fileName);
        }
      }
    }
  } catch (error) {
    console.warn('Error fixing filename encoding:', error);
  }
  
  return fileName;
}

/**
 * Upload file to Cloudinary
 */
const uploadToCloudinary = (buffer, folder = "task-manager") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: "auto",
        // Preserve original file format and don't transform
        flags: "immutable_cache",
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

/**
 * Get download URL for file - ensures original file is downloaded without transformation
 */
function getDownloadUrl(fileUrl, publicId, fileType) {
  if (!fileUrl || typeof fileUrl !== 'string') {
    return fileUrl || null;
  }
  
  try {
    // If it's a Cloudinary URL, add parameters to ensure original file download
    if (fileUrl.includes('cloudinary.com')) {
      try {
        const urlObj = new URL(fileUrl);
        
        // Remove any existing transformation parameters that might modify the file
        // Keep only essential parameters
        const paramsToKeep = ['v']; // version parameter
        const newParams = new URLSearchParams();
        
        // Add version if exists
        if (urlObj.searchParams.has('v')) {
          newParams.set('v', urlObj.searchParams.get('v'));
        }
        
        // Add fl=attachment to force download with original filename
        newParams.set('fl', 'attachment');
        
        // Reconstruct URL without transformations
        // Extract base URL without query params
        const baseUrl = fileUrl.split('?')[0];
        
        // For raw files (documents), ensure we get the original
        if (fileType && (fileType.includes('application/') || fileType.includes('text/'))) {
          // Add _dl parameter to force download
          return `${baseUrl}?${newParams.toString()}&_dl=1`;
        }
        
        return `${baseUrl}?${newParams.toString()}`;
      } catch (error) {
        console.warn('Failed to modify URL for download:', error.message);
        // Fallback: try adding fl=attachment to existing URL
        try {
          const urlObj = new URL(fileUrl);
          urlObj.searchParams.set('fl', 'attachment');
          return urlObj.toString();
        } catch (e) {
          return fileUrl;
        }
      }
    }
  } catch (error) {
    console.warn('Error in getDownloadUrl:', error.message);
  }
  
  // Return original URL if not Cloudinary or can't modify
  return fileUrl;
}

/**
 * @desc    Upload single file
 * @route   POST /api/upload
 * @access  Private
 */
exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file uploaded",
      });
    }

    const { taskId, projectId } = req.body;

    // Determine entityType and entityId
    let entityType, entityId;
    if (taskId) {
      entityType = "TASK";
      entityId = taskId;
    } else if (projectId) {
      entityType = "PROJECT";
      entityId = projectId;
    } else {
      return res.status(400).json({
        success: false,
        error: "Either taskId or projectId is required",
      });
    }

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer);

    // Ensure we have a valid URL
    if (!result) {
      return res.status(500).json({
        success: false,
        error: "Failed to upload file to cloud storage",
      });
    }

    // Get secure_url or construct from public_id
    const fileUrl = result.secure_url || (result.public_id ? cloudinary.url(result.public_id) : null);
    if (!fileUrl) {
      return res.status(500).json({
        success: false,
        error: "Failed to get file URL from cloud storage",
      });
    }

    // Convert userId to ObjectId if needed
    const mongoose = require("mongoose");
    const userIdObjectId = typeof req.user.id === 'string' 
      ? new mongoose.Types.ObjectId(req.user.id) 
      : (req.user._id || req.user.id);
    const entityIdObjectId = typeof entityId === 'string' 
      ? new mongoose.Types.ObjectId(entityId) 
      : entityId;

    // Fix encoding for filename
    const fileName = fixFilenameEncoding(req.file.originalname);

    // Save to database
    const attachment = await Attachment.create({
      fileName: fileName, // Properly encoded filename
      fileUrl: fileUrl, // Full Cloudinary URL
      publicId: result.public_id, // Store public_id for deletion
      fileType: req.file.mimetype || "",
      fileSize: req.file.size || 0, // File size in bytes
      uploaderId: userIdObjectId,
      entityType: entityType,
      entityId: entityIdObjectId,
      createdBy: userIdObjectId,
    });

    // Populate uploader for response
    const populatedAttachment = await Attachment.findById(attachment._id)
      .populate("uploaderId", "userName email firstName lastName avatarUrl")
      .lean();

    // Transform attachment for response
    const { transformUser } = require("../utils/transformData");
    
    // Generate download URL safely
    let downloadUrl = populatedAttachment.fileUrl; // Default to view URL
    try {
      const generatedDownloadUrl = getDownloadUrl(populatedAttachment.fileUrl, populatedAttachment.publicId, populatedAttachment.fileType);
      if (generatedDownloadUrl && generatedDownloadUrl.startsWith('http')) {
        downloadUrl = generatedDownloadUrl;
      }
    } catch (error) {
      console.warn('Error generating download URL for attachment:', populatedAttachment._id, error);
      // Use fileUrl as fallback
    }
    
    const transformedAttachment = {
      id: populatedAttachment._id.toString(),
      name: populatedAttachment.fileName,
      type: populatedAttachment.fileType,
      size: populatedAttachment.fileSize || 0, // File size in bytes
      uploadedBy: populatedAttachment.uploaderId._id?.toString() || populatedAttachment.uploaderId.id,
      user: transformUser(populatedAttachment.uploaderId),
      uploadedAt: populatedAttachment.uploadTime,
      url: populatedAttachment.fileUrl, // Full Cloudinary URL for viewing
      downloadUrl: downloadUrl, // URL for downloading original file
    };

    res.status(201).json({
      success: true,
      data: transformedAttachment,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to upload file",
    });
  }
};

/**
 * @desc    Upload multiple files
 * @route   POST /api/upload/multiple
 * @access  Private
 */
exports.uploadMultipleFiles = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No files uploaded",
      });
    }

    const { taskId, projectId } = req.body;

    // Determine entityType and entityId
    let entityType, entityId;
    if (taskId) {
      entityType = "TASK";
      entityId = taskId;
    } else if (projectId) {
      entityType = "PROJECT";
      entityId = projectId;
    } else {
      return res.status(400).json({
        success: false,
        error: "Either taskId or projectId is required",
      });
    }

    // Convert userId and entityId to ObjectId if needed
    const mongoose = require("mongoose");
    const userIdObjectId = typeof req.user.id === 'string' 
      ? new mongoose.Types.ObjectId(req.user.id) 
      : (req.user._id || req.user.id);
    const entityIdObjectId = typeof entityId === 'string' 
      ? new mongoose.Types.ObjectId(entityId) 
      : entityId;

    // Upload all files to Cloudinary
    const uploadPromises = req.files.map(async (file) => {
      const result = await uploadToCloudinary(file.buffer);
      
      // Fix encoding for filename
      const fileName = fixFilenameEncoding(file.originalname);

      // Get secure_url or construct from public_id
      const fileUrl = result.secure_url || (result.public_id ? cloudinary.url(result.public_id) : null);
      
      return {
        fileName: fileName, // Properly encoded filename
        fileUrl: fileUrl,
        publicId: result.public_id,
        fileType: file.mimetype || "",
        fileSize: file.size || 0, // File size in bytes
        uploaderId: userIdObjectId,
        entityType: entityType,
        entityId: entityIdObjectId,
        createdBy: userIdObjectId,
      };
    });

    const uploadResults = await Promise.all(uploadPromises);

    // Save all to database
    const attachments = await Attachment.insertMany(uploadResults);

    res.status(201).json({
      success: true,
      data: attachments,
    });
  } catch (error) {
    console.error("Upload multiple error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to upload files",
    });
  }
};

/**
 * @desc    Delete file
 * @route   DELETE /api/upload/:id
 * @access  Private
 */
exports.deleteFile = async (req, res) => {
  try {
    const { id } = req.params;

    const attachment = await Attachment.findById(id);

    if (!attachment) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    // Delete from Cloudinary
    if (attachment.publicId) {
      try {
        await cloudinary.uploader.destroy(attachment.publicId);
      } catch (error) {
        console.error("Failed to delete from Cloudinary:", error);
        // Continue with database deletion even if Cloudinary deletion fails
      }
    }

    // Delete from database
    await Attachment.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error("Delete file error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete file",
    });
  }
};

/**
 * @desc    Get attachments by task or project
 * @route   GET /api/upload/attachments
 * @access  Private
 */
exports.getAttachments = async (req, res) => {
  try {
    const { taskId, projectId } = req.query;

    // Validate that at least one ID is provided
    if (!taskId && !projectId) {
      return res.status(400).json({
        success: false,
        error: "Either taskId or projectId is required",
      });
    }

    // Validate MongoDB ObjectId format if provided
    const mongoose = require("mongoose");
    if (taskId && (!mongoose.Types.ObjectId.isValid(taskId))) {
      return res.status(400).json({
        success: false,
        error: "Invalid taskId format",
      });
    }
    if (projectId && (!mongoose.Types.ObjectId.isValid(projectId))) {
      return res.status(400).json({
        success: false,
        error: "Invalid projectId format",
      });
    }

    const filter = {};
    if (taskId) {
      filter.entityType = "TASK";
      filter.entityId = new mongoose.Types.ObjectId(taskId);
    } else if (projectId) {
      filter.entityType = "PROJECT";
      filter.entityId = new mongoose.Types.ObjectId(projectId);
    }

    const attachments = await Attachment.find(filter)
      .populate("uploaderId", "userName email firstName lastName avatarUrl")
      .sort({ uploadTime: -1 })
      .lean();

    // Transform attachments to frontend format
    const { transformUser } = require("../utils/transformData");
    const transformedAttachments = attachments.map((a) => {
      // Ensure fileUrl is a valid full URL
      let fileUrl = a.fileUrl || '';
      if (!fileUrl || (!fileUrl.startsWith('http://') && !fileUrl.startsWith('https://'))) {
        console.warn('Invalid file URL found:', fileUrl);
        // If it's just a public_id, try to construct Cloudinary URL
        if (a.publicId && typeof a.publicId === 'string') {
          try {
            fileUrl = cloudinary.url(a.publicId);
          } catch (error) {
            console.warn('Failed to construct URL from publicId:', error.message);
          }
        } else if (fileUrl && !fileUrl.includes('/')) {
          // Fallback: try to construct URL from fileUrl if it looks like public_id
          try {
            fileUrl = cloudinary.url(fileUrl);
          } catch (error) {
            console.warn('Failed to construct URL from fileUrl:', error.message);
          }
        }
        // If still no valid URL, use empty string
        if (!fileUrl || (!fileUrl.startsWith('http://') && !fileUrl.startsWith('https://'))) {
          fileUrl = '';
        }
      }
      
      // Generate download URL safely
      let downloadUrl = fileUrl; // Default to view URL
      try {
        const generatedDownloadUrl = getDownloadUrl(fileUrl, a.publicId, a.fileType);
        if (generatedDownloadUrl && typeof generatedDownloadUrl === 'string' && generatedDownloadUrl.startsWith('http')) {
          downloadUrl = generatedDownloadUrl;
        }
      } catch (error) {
        console.warn('Error generating download URL for attachment:', a._id, error.message);
        // Use fileUrl as fallback
      }
      
      return {
        id: a._id.toString(),
        name: a.fileName || 'Unknown file',
        type: a.fileType || '',
        size: a.fileSize || 0, // File size in bytes from database
        uploadedBy: a.uploaderId?._id?.toString() || a.uploaderId?.id || '',
        user: a.uploaderId ? transformUser(a.uploaderId) : null,
        uploadedAt: a.uploadTime || new Date().toISOString(),
        url: fileUrl, // Full Cloudinary URL for viewing
        downloadUrl: downloadUrl, // URL for downloading original file
      };
    });

    res.json({
      success: true,
      data: transformedAttachments,
    });
  } catch (error) {
    console.error("Get attachments error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch attachments",
      details: error.message,
    });
  }
};
