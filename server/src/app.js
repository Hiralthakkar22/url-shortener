const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes/apiRoutes");
const { redirect } = require("./controllers/urlController");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const cache = require("./cache/redis");
const { corsOrigin } = require("./config");
const { CODE_PATTERN } = require("./utils/validators");

const app = express();

app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: "20kb" }));

app.get("/health", (req, res) => res.json({ status: "ok", redis: cache.ready() ? "connected" : "not connected" }));
app.use("/api", apiRoutes);

app.get("/:shortCode", (req, res, next) => {
  if (!CODE_PATTERN.test(req.params.shortCode)) return next();
  return redirect(req, res);
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
