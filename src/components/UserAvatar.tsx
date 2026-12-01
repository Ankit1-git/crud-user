"use client";

import Image from "next/image";

interface UserAvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: "sm" | "md" | "lg";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  sm: "h-10 w-10 text-xs",
  md: "h-14 w-14 text-sm",
  lg: "h-24 w-24 text-xl",
};

const SIZE_PIXELS: Record<NonNullable<UserAvatarProps["size"]>, number> = {
  sm: 40,
  md: 56,
  lg: 96,
};

export function UserAvatar({ name, imageUrl, size = "md" }: UserAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const px = SIZE_PIXELS[size];

  if (imageUrl) {
    return (
      <div
        className={`${sizeClass} relative shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-xs`}
      >
        <Image
          src={imageUrl}
          alt={`${name}'s profile photo`}
          width={px}
          height={px}
          unoptimized
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-gradient-to-br from-indigo-500 to-sky-500 font-semibold text-white shadow-xs`}
      aria-label={`${name}'s initials avatar`}
    >
      {getInitials(name)}
    </div>
  );
}
