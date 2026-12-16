import { BackToLobbyLink } from "../components/BackToLobbyLink";

export function NotFoundPage() {
  return (
    <section>
      <BackToLobbyLink />
      <h2>Page not found</h2>
      <p>There is nothing at this address.</p>
    </section>
  );
}
