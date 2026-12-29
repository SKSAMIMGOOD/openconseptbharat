export const FEEDBACK_EMAIL = "socialmediasamim@gmail.com";
export const FEEDBACK_DEFAULT_SUBJECT = "Feedback - Print Ready Designs";

export const FEEDBACK_DIALOG_CONTENT = {
  title: "Share your feedback",
  description:
    "Found a bug, have a suggestion, or want to request a new feature? We'd love to hear from you!",
  footer: "Your feedback helps us improve and keep our tools free. 💜",
  copySuccessToast: "Email copied! You're one step away from making us better. 💜",
  copyFailureToast:
    "Couldn't copy automatically. Please select and copy the email address manually.",
} as const;

export function getGmailComposeUrl(
  email: string = FEEDBACK_EMAIL,
  subject: string = FEEDBACK_DEFAULT_SUBJECT
): string {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: email,
    su: subject,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function getMailtoUrl(
  email: string = FEEDBACK_EMAIL,
  subject: string = FEEDBACK_DEFAULT_SUBJECT
): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
