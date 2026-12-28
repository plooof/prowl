export const maxUploadReports = 100

/** One per report sent, in the same order. */
export interface UploadResult {
  status: 'created' | 'updated' | 'duplicate' | 'rejected'
  error?: string
}
