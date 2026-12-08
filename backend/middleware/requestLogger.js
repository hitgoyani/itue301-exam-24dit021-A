module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  const path = req.path;
  res.on('finish', () => {
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${elapsed.toFixed(2)} ms]`);
  });
  next();
};
