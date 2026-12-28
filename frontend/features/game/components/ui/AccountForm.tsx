"use client";

import { useState, type FormEvent } from "react";
import { useGameState, useGameStore } from "../../state/GameStoreContext";

const LINK = "text-base text-gold underline underline-offset-4 hover:text-gold-light";
const FIELD =
  "w-full bg-ink px-3 py-1.5 text-lg text-cream shadow-[0_0_0_2px_#94702f] outline-none focus:shadow-[0_0_0_2px_#f0cf84]";

/** Title screen: account of the hotel server (the game is then saved online). */
export function AccountForm() {
  const store = useGameStore();
  const account = useGameState((s) => s.account);
  const busy = useGameState((s) => s.busy);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (account) {
    return (
      <p className="text-center text-lg text-cream">
        Connecté : <strong className="text-gold-light">{account.username}</strong> ·{" "}
        <button
          type="button"
          className={LINK}
          disabled={busy}
          onClick={() => void store.actions.logout()}
        >
          Se déconnecter
        </button>
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" className={LINK} onClick={() => setOpen(true)}>
        Se connecter pour jouer en ligne
      </button>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(await store.actions.signIn(mode, username, password));
  };
  const registering = mode === "register";
  return (
    <form
      onSubmit={(event) => void submit(event)}
      // The game reads the keyboard of the whole window: typing must stay here.
      onKeyDown={(event) => event.stopPropagation()}
      className="gui-frame-thin w-72 space-y-2 px-4 py-3 text-left"
      aria-label={registering ? "Créer un compte" : "Se connecter"}
    >
      <label className="block text-base text-cream">
        Pseudo
        <input
          className={FIELD}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          pattern="[A-Za-z0-9_\-]{3,24}"
          title="3 à 24 lettres sans accent, chiffres, - ou _"
          required
          autoFocus
        />
      </label>
      <label className="block text-base text-cream">
        Mot de passe
        <input
          className={FIELD}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={registering ? "new-password" : "current-password"}
          minLength={8}
          title="8 caractères au minimum"
          required
        />
      </label>
      {error ? (
        <p role="alert" className="text-base text-[#ff8a7a]">
          {error}
        </p>
      ) : null}
      <button type="submit" className="gui-button" disabled={busy}>
        {busy ? "Connexion…" : registering ? "Créer mon compte" : "Se connecter"}
      </button>
      <button
        type="button"
        className={LINK}
        onClick={() => {
          setMode(registering ? "login" : "register");
          setError(null);
        }}
      >
        {registering ? "J'ai déjà un compte" : "Créer un compte"}
      </button>
    </form>
  );
}
