const HttpError = require("../utils/HttpError");

function notFound(req, res, next) {
  next(new HttpError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") err = new HttpError(400, "Request body is not valid JSON");

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message,
    ...(err.details && { details: err.details }),
  });
}

module.exports = { notFound, errorHandler };
