import { useAuth } from "../context/AuthContext";
import ResourcesView from "../components/ResourcesView";

/** Main page for standard users: their resources, public ones, and ones shared with them. */
export default function MainPage() {
  const { user } = useAuth();

  return (
    <section>
      <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
        User
      </span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        Your resources
      </h1>
      <p className="mt-2 text-slate-600">Signed in as {user?.username}.</p>
      <ResourcesView isAdmin={false} />
    </section>
  );
}
