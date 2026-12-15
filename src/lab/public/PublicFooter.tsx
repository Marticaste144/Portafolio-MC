import { profile } from "../../data/profile";

export function PublicFooter() {
  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto flex max-w-[76rem] flex-col gap-3 px-5 pt-8 pb-28 text-[0.875rem] text-fg-3 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          {profile.name} · {new Date().getFullYear()}
        </p>
        <p>Diseñado y desarrollado por mí, con React y TypeScript.</p>
      </div>
    </footer>
  );
}
