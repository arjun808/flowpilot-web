export interface ApiSuccessResponse<T> {
  success: true
  data: T
  message?: string
}

export interface ApiFieldError {
  field?: string
  path?: string
  message: string
}

export interface ApiErrorEnvelope {
  success?: false
  message?: string
  error?:
    | string
    | {
        code?: string
        message?: string
        details?: ApiFieldError[] | Record<string, string[] | string>
      }
  code?: string
  errors?: ApiFieldError[] | Record<string, string[] | string>
}
