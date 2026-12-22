const urlService = require("../services/urlService");
const { validateShortenBody, validatePagination } = require("../utils/validators");

async function shorten(req, res) {
  const input = validateShortenBody(req.body);
  const result = await urlService.shorten(input);
  res.status(201).json(result);
}

async function list(req, res) {
  res.json(await urlService.list(validatePagination(req.query)));
}

async function analytics(req, res) {
  res.json(await urlService.analytics(req.params.shortCode));
}

async function remove(req, res) {
  await urlService.remove(req.params.shortCode);
  res.json({ message: "Short URL deleted" });
}

async function redirect(req, res) {
  const originalUrl = await urlService.resolve(req.params.shortCode);
  res.redirect(302, originalUrl);
}

module.exports = { shorten, list, analytics, remove, redirect };
