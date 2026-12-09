import { Navbar } from "../components/ui/Navbar";

export function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="mt-2 text-sm text-gray-600">
            You are signed in. Event management features will appear here in
            the upcoming phases.
          </p>
        </div>
      </main>
    </div>
  );
}
