import { ButtonLink } from "@/components/ButtonLink";
import { Logo } from "@/components/Logo";
import { StateMessage } from "@/components/StateMessage";

export function NotFoundPage() {
  return (
    <main className="mx-auto grid max-w-xl gap-8 p-6 pt-20">
      <Logo />
      <StateMessage
        title="End of the line"
        action={<ButtonLink to="/">Back to the start</ButtonLink>}
      >
        There is no page at this address. The link may be old, or mistyped.
      </StateMessage>
    </main>
  );
}
