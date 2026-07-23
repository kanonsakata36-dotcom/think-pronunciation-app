const logger = {
  debug: (...args: unknown[]) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(...args);
    }
  },
  warn: (...args: unknown[]) => {
    if (process.env.NODE_ENV === "development") {
      console.warn(...args);
    }
  },
  error: (...args: unknown[]) => {
    // errors are always logged (server-side only)
    if (typeof window === "undefined") {
      console.error(...args);
    }
  },
};

export default logger;
