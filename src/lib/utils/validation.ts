import { ZodError } from 'zod'

/**
 * Helper function to safely access ZodError issues
 */
export function getZodErrorDetails(error: ZodError) {
  return error.issues || []
}

/**
 * Helper function to format ZodError for API responses
 */
export function formatZodError(error: ZodError) {
  return {
    error: 'Validation failed',
    details: getZodErrorDetails(error),
  }
}
