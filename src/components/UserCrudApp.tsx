"use client";

import { useEffect, useRef, useState } from "react";
import type { UserRecord } from "@/lib/types";
import { UserAvatar } from "./UserAvatar";

interface UserCrudAppProps {
  initialUsers: UserRecord[];
}

interface ToastState {
  type: "success" | "error";
  message: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function UserCrudApp({ initialUsers }: UserCrudAppProps) {
  const [users, setUsers] = useState<UserRecord[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingList, setIsLoadingList] = useState(false);

  // Form state
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [age, setAge] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete confirmation & toast
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Revoke object URL when preview changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  function resetForm() {
    setEditingUser(null);
    setName("");
    setEmail("");
    setAge("");
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setRemoveExistingImage(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function startEdit(user: UserRecord) {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setAge(String(user.age));
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setRemoveExistingImage(false);
    setConfirmDeleteId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFileSelection(file: File | null) {
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
      setToast({
        type: "error",
        message: "Please choose a JPG, PNG, WebP, or GIF image.",
      });
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setToast({
        type: "error",
        message: "Image size must be 5 MB or less.",
      });
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveExistingImage(false);
  }

  function handleRemoveImage() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (editingUser?.image_url) {
      setRemoveExistingImage(true);
    }
  }

  async function fetchUsers(query = searchQuery) {
    setIsLoadingList(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      const res = await fetch(`/api/users${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load users.");
      }
      setUsers(data.users);
    } catch (err) {
      setToast({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load users.",
      });
    } finally {
      setIsLoadingList(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const parsedAge = Number.parseInt(age.trim(), 10);

    if (trimmedName.length < 2) {
      setToast({ type: "error", message: "Name must be at least 2 characters." });
      return;
    }
    if (!trimmedEmail) {
      setToast({ type: "error", message: "Please enter a valid email address." });
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 150) {
      setToast({
        type: "error",
        message: "Age must be a whole number between 1 and 150.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", trimmedName);
      formData.append("email", trimmedEmail);
      formData.append("age", String(parsedAge));
      if (selectedFile) {
        formData.append("image", selectedFile);
      }
      if (editingUser && removeExistingImage && !selectedFile) {
        formData.append("removeImage", "true");
      }

      const endpoint = editingUser
        ? `/api/users/${editingUser.id}`
        : "/api/users";
      const method = editingUser ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not save user.");
      }

      const wasEditing = Boolean(editingUser);
      resetForm();
      await fetchUsers(searchQuery);
      setToast({
        type: "success",
        message: wasEditing
          ? `Updated ${data.user.name} successfully.`
          : `Created ${data.user.name} successfully.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        message: err instanceof Error ? err.message : "Could not save user.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete user.");
      }

      if (editingUser?.id === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setUsers((prev) => prev.filter((user) => user.id !== id));
      setToast({ type: "success", message: "User deleted successfully." });
    } catch (err) {
      setToast({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete user.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await fetchUsers(searchQuery);
  }

  const activeAvatarPreview =
    previewUrl ??
    (!removeExistingImage && editingUser ? editingUser.image_url : null);
  const hasPhoto = Boolean(activeAvatarPreview);
  const photoCount = users.filter((u) => Boolean(u.image_url)).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                User Profiles CRUD
              </h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Next.js + Node.js + PostgreSQL (<code className="font-mono text-xs text-slate-700">crudOne</code>) with profile image uploads
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-slate-700">
              {users.length} {users.length === 1 ? "User" : "Users"}
            </span>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-indigo-700">
              {photoCount} With Photos
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {toast && (
          <div
            role="alert"
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 rounded-md px-2 py-0.5 text-xs hover:bg-black/5"
              aria-label="Dismiss notification"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Create / Edit Form */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {editingUser ? `Edit User #${editingUser.id}` : "Create User"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {editingUser
                      ? "Update details or replace the profile image."
                      : "Upload a profile photo and enter user details."}
                  </p>
                </div>
                {editingUser && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Image Upload Dropzone */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Profile Image
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0] ?? null;
                      handleFileSelection(file);
                    }}
                    className={`flex items-center gap-4 rounded-xl border-2 border-dashed p-4 transition ${
                      isDragging
                        ? "border-indigo-500 bg-indigo-50/70"
                        : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                    }`}
                  >
                    {activeAvatarPreview ? (
                      <UserAvatar
                        name={name || "User"}
                        imageUrl={activeAvatarPreview}
                        size="lg"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
                        <svg
                          className="h-9 w-9"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                          />
                        </svg>
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        ref={fileInputRef}
                        id="user-image-input"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) =>
                          handleFileSelection(e.target.files?.[0] ?? null)
                        }
                        className="sr-only"
                      />
                      <div className="flex flex-wrap gap-2">
                        <label
                          htmlFor="user-image-input"
                          className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-300 transition hover:bg-slate-50"
                        >
                          {hasPhoto ? "Change Photo" : "Upload Photo"}
                        </label>
                        {hasPhoto && (
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {selectedFile
                          ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                          : "Drag & drop or click to upload JPG, PNG, WebP, or GIF (max 5 MB)."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label
                    htmlFor="user-name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="user-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ankit Sharma"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="user-email"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Email Address
                  </label>
                  <input
                    id="user-email"
                    type="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. ankit@example.com"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Age */}
                <div>
                  <label
                    htmlFor="user-age"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Age
                  </label>
                  <input
                    id="user-age"
                    type="number"
                    required
                    min={1}
                    max={150}
                    step={1}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 24"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? editingUser
                      ? "Saving Changes..."
                      : "Creating User..."
                    : editingUser
                    ? "Save Changes"
                    : "Create User"}
                </button>
              </form>
            </div>
          </section>

          {/* Users Directory */}
          <section className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Registered Users
                  </h2>
                  <p className="text-xs text-slate-500">
                    Stored live in PostgreSQL table <code className="font-mono">public.users</code>
                  </p>
                </div>

                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSearchQuery(next);
                      if (next === "") {
                        void fetchUsers("");
                      }
                    }}
                    placeholder="Search name or email..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 sm:w-56"
                  />
                  <button
                    type="submit"
                    disabled={isLoadingList}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    {isLoadingList ? "..." : "Search"}
                  </button>
                </form>
              </div>

              {users.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    {searchQuery.trim()
                      ? "No matching users found."
                      : "No users yet."}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {searchQuery.trim()
                      ? "Try clearing the search query."
                      : "Use the form on the left to add your first user with an image."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {users.map((user) => {
                    const isEditingThis = editingUser?.id === user.id;
                    const isConfirmingDelete = confirmDeleteId === user.id;

                    return (
                      <li
                        key={user.id}
                        className={`flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between ${
                          isEditingThis ? "rounded-xl bg-indigo-50/50 px-3" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <UserAvatar
                            name={user.name}
                            imageUrl={user.image_url}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {user.name}
                              </p>
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                Age {user.age}
                              </span>
                            </div>
                            <p className="truncate text-sm text-slate-500">
                              {user.email}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              ID #{user.id} · Added {formatDate(user.created_at)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingId === user.id}
                                onClick={() => handleDelete(user.id)}
                                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                              >
                                {deletingId === user.id ? "Deleting..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === user.id}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(user)}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(user.id)}
                                className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
