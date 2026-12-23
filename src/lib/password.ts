const COMMON_WEAK_PASSWORDS = new Set([
  "password1234",
  "password12345",
  "123456789012",
  "qwertyuiop12",
  "admin@123456",
  "swethahospital",
  "welcome12345",
  "letmein12345",
]);

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  valid: boolean;
  issues: string[];
}

export function checkPasswordStrength(pw: string): PasswordStrength {
  const issues: string[] = [];
  if (pw.length < 12) issues.push("At least 12 characters required");
  if (!/[a-z]/.test(pw)) issues.push("Add a lowercase letter");
  if (!/[A-Z]/.test(pw)) issues.push("Add an uppercase letter");
  if (!/[0-9]/.test(pw)) issues.push("Add a number");
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push("Add a symbol (e.g. ! @ # $)");
  if (COMMON_WEAK_PASSWORDS.has(pw.toLowerCase())) {
    issues.push("This password is too common");
  }

  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (COMMON_WEAK_PASSWORDS.has(pw.toLowerCase())) score = 1;

  const clamped = Math.min(4, Math.max(0, score)) as 0 | 1 | 2 | 3 | 4;
  const labels = ["Too weak", "Weak", "Fair", "Strong", "Very strong"];

  return {
    score: clamped,
    label: labels[clamped],
    valid: issues.length === 0,
    issues,
  };
}
