import { useMutation } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/session/SessionProvider";

// The account comes from `bun run db:seed`. Builds without these variables, or
// development without seed data, simply have no demo.
const email = import.meta.env.VITE_DEMO_EMAIL;
const password = import.meta.env.VITE_DEMO_PASSWORD;

export function DemoSignIn(props: ComponentProps<typeof Button>) {
  const { signIn } = useSession();
  const demo = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      signIn(email, password),
    onError: () =>
      toast.error("The demo account is not available. Has the seed been run?"),
  });

  if (!email || !password) return null;
  return (
    <Button
      size="lg"
      {...props}
      disabled={demo.isPending}
      onClick={() => demo.mutate({ email, password })}
    >
      {demo.isPending ? "Opening the demo" : "Try the demo"}
    </Button>
  );
}
