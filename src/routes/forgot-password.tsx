import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/routes/login";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Password Recovery — PINDI CRUST" },
      {
        name: "description",
        content: "Password recovery availability for PINDI CRUST accounts.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Password recovery unavailable"
      subtitle="Password reset emails are currently unavailable."
    >
      <Button asChild variant="hero" size="lg" className="w-full">
        <Link to="/login">Back to sign in</Link>
      </Button>
    </AuthShell>
  );
}
