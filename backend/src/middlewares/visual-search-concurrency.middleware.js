
const MAX_CONCURRENT_REQUESTS = 2;

let activeRequests = 0;

export function visualSearchConcurrency(req, res, next) {
  if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
    return res.status(429).json({
      success: false,
      message: 'Visual Search is currently busy. Please try again later.',
    });
  }

  activeRequests++;

  let released = false;

  const releaseSlot = () => {
    if (released) {
      return;
    }

    released = true;
    activeRequests--;
  };

  res.once('finish', releaseSlot);
  res.once('close', releaseSlot);

  next();
}
