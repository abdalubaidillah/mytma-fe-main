"use client";

import { ProfileForm } from "@/components/account/profile-form";

export default function AccountProfilePage() {
  return (
    <>
      <h1 className="text-lg font-semibold mb-6">Your Profile</h1>
      <ProfileForm />
    </>
  );
}
