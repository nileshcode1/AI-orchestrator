import AuthFlow from "../features/auth/AuthFlow";

export default function ResetPasswordPage() {
  return <AuthFlow initialMode="forgot-password" />;
}
