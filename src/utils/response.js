const wantsHtml = (req) => {
  const accept = req.headers.accept || '';
  const contentType = req.headers['content-type'] || '';
  return accept.includes('text/html') || 
         contentType.includes('application/x-www-form-urlencoded') ||
         contentType.includes('multipart/form-data') ||
         req.query.format === 'html';
};

const sendResponse = (req, res, statusCode, templateName, data) => {
  if (wantsHtml(req)) {
    if (statusCode === 201 || (req.method !== 'GET' && statusCode === 200)) {
      const redirectUrl = data.redirectUrl || `/${templateName.split('/')[0]}`;
      return res.redirect(redirectUrl);
    }
    // Render the Twig view
    return res.status(statusCode).render(templateName, data);
  } else {
    // Return standard API JSON
    const jsonData = data.json !== undefined ? data.json : data;
    return res.status(statusCode).json(jsonData);
  }
};

const sendError = (req, res, statusCode, templateName, errorMessages, data = {}) => {
  if (wantsHtml(req)) {
    const errors = Array.isArray(errorMessages) ? errorMessages : [errorMessages];
    return res.status(statusCode).render(templateName, { ...data, errors });
  } else {
    return res.status(statusCode).json({ error: errorMessages });
  }
};

module.exports = {
  wantsHtml,
  sendResponse,
  sendError
};
