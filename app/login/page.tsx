import { auth } from "@/auth";
import { signInWithGitHub } from "@/app/auth-actions";
import { redirect } from "next/navigation";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if ((await auth())?.user) redirect("/projects");
  const { error } = await searchParams;
  return (
    <section className="max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <p className="text-zinc-600">
        Sign in to manage projects you have been granted access to.
      </p>
      {error && (
        <p role="alert">Sign-in could not be completed. Please try again.</p>
      )}
      <form action={signInWithGitHub}>
        <button
          className="rounded bg-zinc-900 px-4 py-2 text-white"
          type="submit"
        >
          Sign in with GitHub
        </button>
      </form>
    </section>
  );
}
