"use client";

import { useState } from "react";

export function AdminPasswordForm({ editorOnly = false }: { editorOnly?: boolean }) {
  const [username, setUsername] = useState(editorOnly ? "editor" : "admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, ...(username === "staff" ? { email } : {}) }),
      });
      if (!res.ok) {
        setError("Sign-in failed. Check your credentials.");
        return;
      }
      const { redirectTo } = await res.json();
      if (redirectTo !== "/admin" && redirectTo !== "/admin/applications") {
        throw new Error("Unexpected admin sign-in destination");
      }
      window.location.assign(redirectTo);
    } catch {
      setError("Could not sign in. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="admin-username" className="mb-1 block text-sm font-medium text-gray-700">
          Username
        </label>
        <select id="admin-username" name="username" value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm">
          {!editorOnly && <option value="admin">admin · Client and order admin</option>}
          <option value="staff">Individual staff account</option>
          <option value="editor">editor · Editor applications</option>
        </select>
      </div>
      {username === "staff" && (
        <label className="block text-sm font-medium text-gray-700">
          Staff email
          <input className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5" type="email"
            value={email} onChange={(event) => setEmail(event.target.value.trim())} autoComplete="username" required />
        </label>
      )}
      <div>
        <label
          htmlFor="admin-password"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
          autoComplete="current-password"
          required
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <button
        type="submit"
        disabled={loading || !password}
        className="w-full rounded-lg bg-navy py-2.5 font-semibold text-white transition-colors hover:bg-navy/90 disabled:opacity-50"
      >
        {loading ? "Signing in…" : "Sign In"}
      </button>
    </form>
  );
}
