export function actionErrorMessage(
  error: { validationErrors?: unknown },
  messages: { invalid: string; failed: string }
) {
  return error.validationErrors ? messages.invalid : messages.failed;
}
