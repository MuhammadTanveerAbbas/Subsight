type ErrorLike = {
  message?: unknown;
  error_description?: unknown;
  details?: unknown;
  hint?: unknown;
  code?: unknown;
  stack?: unknown;
};

export function logError(error: unknown, context?: Record<string, unknown>) {
  let errorMessage = 'Unknown error';
  let errorStack = '';
  
  try {
    if (error instanceof Error) {
      errorMessage = error.message || 'Error with no message';
      errorStack = error.stack || '';
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else if (error && typeof error === 'object') {
      // Handle Supabase errors
      const err = error as ErrorLike;
      if (err.message) {
        errorMessage = String(err.message);
      } else if (err.error_description) {
        errorMessage = String(err.error_description);
      } else if (err.details) {
        errorMessage = String(err.details);
      } else if (err.hint) {
        errorMessage = String(err.hint);
      } else if (err.code) {
        errorMessage = `Error code: ${err.code}`;
      } else {
        try {
          errorMessage = JSON.stringify(error);
        } catch {
          errorMessage = 'Unable to stringify error object';
        }
      }
      errorStack = typeof err.stack === 'string' ? err.stack : '';
    }
  } catch {
    errorMessage = 'Error occurred while processing error';
  }
  
  if (process.env.NODE_ENV === 'production') {
    console.error('[Production Error]', {
      message: errorMessage || 'Unknown',
      stack: errorStack,
      context,
      timestamp: new Date().toISOString(),
    });
  } else {
    console.error('[Dev Error]', {
      message: errorMessage || 'Unknown',
      stack: errorStack,
      context,
      rawError: error,
    });
  }
}
