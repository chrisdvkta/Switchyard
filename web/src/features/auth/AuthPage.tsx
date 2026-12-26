import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { ApiError } from "@/api/client";
import { FormError, FormField } from "@/components/FormField";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/session/SessionProvider";
import { DemoSignIn } from "./DemoSignIn";

type Credentials = { name: string; email: string; password: string };

const copy = {
  "sign-in": {
    title: "Sign in",
    submit: "Sign in",
    pending: "Signing in",
    switchText: "New here?",
    switchLink: "Create an account",
    switchTo: "/register",
  },
  "sign-up": {
    title: "Create your account",
    submit: "Create account",
    pending: "Creating account",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    switchTo: "/login",
  },
};

export function AuthPage({ mode }: { mode: keyof typeof copy }) {
  const isSignUp = mode === "sign-up";
  const text = copy[mode];
  const session = useSession();
  const { state } = useLocation();

  const submit = useMutation({
    mutationFn: ({ name, email, password }: Credentials) =>
      isSignUp
        ? session.signUp(name, email, password)
        : session.signIn(email, password),
  });
  const fieldErrors =
    submit.error instanceof ApiError ? submit.error.fieldErrors : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field) ?? "");
    submit.mutate({
      name: read("name"),
      email: read("email"),
      password: read("password"),
    });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Switchyard, home" className="flex">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>
      <main className="grid flex-1 place-items-center p-4 pb-24">
        {/* The key starts over when switching between the two forms. */}
        <div key={mode} className="grid w-full max-w-sm gap-6">
          <h1 className="text-3xl font-extrabold tracking-tight">
            {text.title}
          </h1>
          <form
            onSubmit={handleSubmit}
            onInput={submit.error ? submit.reset : undefined}
            noValidate
            className="grid gap-4"
          >
            {hasFieldErrors ? null : <FormError error={submit.error} />}
            {isSignUp ? (
              <FormField label="Name" error={fieldErrors.name}>
                {(props) => (
                  <Input {...props} name="name" autoComplete="name" autoFocus />
                )}
              </FormField>
            ) : null}
            <FormField label="Email" error={fieldErrors.email}>
              {(props) => (
                <Input
                  {...props}
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus={!isSignUp}
                />
              )}
            </FormField>
            <FormField
              label="Password"
              error={fieldErrors.password}
              hint={isSignUp ? "At least 8 characters" : undefined}
            >
              {(props) => (
                <Input
                  {...props}
                  name="password"
                  type="password"
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
              )}
            </FormField>
            <Button type="submit" size="lg" disabled={submit.isPending}>
              {submit.isPending ? text.pending : text.submit}
            </Button>
          </form>
          <DemoSignIn variant="outline" />
          <p className="text-muted-foreground">
            {text.switchText}{" "}
            <Link
              to={text.switchTo}
              state={state}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {text.switchLink}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
