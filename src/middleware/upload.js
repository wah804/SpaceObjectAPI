const path = require('path');
const fs = require('fs');
const { Galaxy, Star, Planet } = require('../models');

// Defines the Express middleware that will upload our image
const uploadImage = async (req, res, next) => {
  // If the previous middleware did not pass us an imageId or imageModel then bail
  if (!req.imageId || !req.imageModel) {
    return next();
  }

  // Check to see if there are any files to upload
  if (req.files && req.files.image) {
    try {
      const file = req.files.image;
      
      // Get the extension from the incoming file (ie: .png,.jpg,.gif)
      const extension = path.extname(file.name).toLowerCase();
      
      // Create the public/images directory if it doesn't exist
      const uploadDir = path.join(__dirname, '../../public/images');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Define the absolute final file path for this image
      const filename = `${req.imageModel}-${req.imageId}${extension}`;
      const uploadPath = path.join(uploadDir, filename);

      // Perform the move/mv operation that moves the file from a temp directory to our final path
      await file.mv(uploadPath);

      // Update the correct Model with the new file extension uploaded
      let Model;
      if (req.imageModel === 'galaxy') Model = Galaxy;
      else if (req.imageModel === 'star') Model = Star;
      else if (req.imageModel === 'planet') Model = Planet;

      if (Model) {
        await Model.update(
          { extension },
          { where: { id: Number(req.imageId) } }
        );
      }
    } catch (error) {
      console.error('Error in uploadImage middleware:', error);
      return next(error);
    }
  }
  
  next();
};

module.exports = { uploadImage };
