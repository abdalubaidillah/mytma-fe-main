"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Transfer } from "@/components/ui/transfer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Check, X } from "lucide-react";

import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { passwordChecks, strongPassword } from "@/lib/utils";
import useProfile from "@/hooks/zustand/use-profile";

const areArraysEqual = (a: string[], b: string[]) => {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
};

const baseSchema = z.object({
  name: z.string().refine((v) => v.length > 0, "Name cannot be empty"),
  email: z.string().trim().email("Invalid email"),
  auth_type: z.enum(["local", "telkom-auth"]),
  originalauth_type: z.string().optional(),
  password: z.string().trim().optional(),
  gender: z.enum(["male", "female", "unspecified"]).optional(),
  birth: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Birth date must be YYYY-MM-DD"
    ),
  role: z.object().optional(),
  mainRole: z.string().optional(),
});

const formSchema = baseSchema.superRefine((data, ctx) => {
  if (data.auth_type === "local") {
    if (data.originalauth_type === "telkom-auth" && !data.password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "Password is required when switching to Local authentication",
      });
    } else if (data.password && !strongPassword(data.password)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol",
      });
    }
  }
});

type FormValues = z.infer<typeof formSchema>;

export default function EditPageManageUsers({
  user_id,
}: {
  user_id: string;
}) {
  const { profile, isLoading: profileLoading, hasHydrated, setProfile } = useProfile();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [value, setValue] = useState<string[]>([]);
  const [initialRoleIds, setInitialRoleIds] = useState<string[]>([]);
  const [isRolesReady, setIsRolesReady] = useState(false);

  const loading = profileLoading || !hasHydrated;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["user-detail", user_id],
    queryFn: async () => {
      const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/users/${user_id}`, {
        method: "GET",
      });

      if (res.status === 404) {
        throw new Error("NOT_FOUND");
      }

      if (!res.ok) {
        throw new Error("FETCH_FAILED");
      }

      const data = await res.json();

      const get_data = data?.data;
      if (!get_data || !get_data?.id) {
        throw new Error("NOT_FOUND");
      }

      return get_data;
    },
    enabled: !!user_id,
  });

  const {
    data: userRolesData,
    isLoading: isLoadingUserRoles,
    isError: isErrorRoles,
  } = useQuery({
    queryKey: ["user-role-detail", user_id],
    queryFn: async () => {
      const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/users/${user_id}/roles`, {
        method: "GET",
      });

      if (res.status === 404) {
        throw new Error("NOT_FOUND");
      }

      if (!res.ok) {
        throw new Error("FETCH_FAILED");
      }

      const data = await res.json();

      const get_data = data?.data;

      if (!Array.isArray(get_data)) {
        throw new Error("NOT_FOUND");
      }

      return get_data;
    },
    enabled: !!user_id,
  });

  const { data: roles, isLoading: isLoadingRoles } = useQuery({
    queryKey: ["roles-list"],
    queryFn: async () => {
      const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/roles?limit=999`, {
        method: "GET",
        headers: {
          accept: "application/json",
          "Content-type": "application/json",
        },
      });

      if (!get_data.ok) {
        toast.error("Tidak dapat mengambil data roles");
      }

      const result = await get_data.json();

      return result;
    },
  });

  const roleItems = useMemo(() => {
    if (!roles?.data) return [];

    return roles.data.map((role: { id: string | number; display_name: string }) => ({
      key: String(role.id),
      title: role.display_name,
    }));
  }, [roles]);

  useEffect(() => {
    if (!Array.isArray(userRolesData)) return;
    if (!roleItems.length) return;

    const ids = userRolesData.map((r: { id: string }) => String(r.id));

    setInitialRoleIds(ids);
    setValue(ids);
    setIsRolesReady(true);
  }, [userRolesData, roleItems]);

  const dataIsEmpty =
    !data ||
    !data?.id ||
    typeof data?.name !== "string" ||
    typeof data?.email !== "string";

  useEffect(() => {
    if (!isLoading && dataIsEmpty && isError) {
      toast.error("User not found");
      setTimeout(() => {
        router.push("/admin/manage-users");
      }, 1000);
    }
  }, [dataIsEmpty, isLoading, isError, router]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      auth_type: "local",
      originalauth_type: "local",
      password: "",
      gender: "unspecified",
      birth: undefined,
      mainRole: "",
    },
  });

  const auth_typeWatch = form.watch("auth_type");
  const currentMainRole = form.watch("mainRole");

  useEffect(() => {
    if (!isRolesReady) return;

    if (currentMainRole && !value.includes(currentMainRole)) {
      form.setValue("mainRole", "");
    }
  }, [value, currentMainRole, form, isRolesReady]);

  useEffect(() => {
    if (data && !dataIsEmpty) {
      let dbauth_type = data?.auth_type || data?.auth_type || "local";

      if (typeof dbauth_type === "string") {
        dbauth_type = dbauth_type.trim().toLowerCase();
        if (dbauth_type === "telkom_auth") dbauth_type = "telkom-auth";
      }

      if (!["local", "telkom-auth"].includes(dbauth_type)) {
        dbauth_type = "local";
      }

      form.reset({
        name: data?.name,
        email: data?.email,
        auth_type: dbauth_type,
        originalauth_type: dbauth_type,
        gender: data?.gender || "unspecified",
        birth: data?.birth ? data?.birth.split("T")[0] : undefined,
        password: "",
        mainRole: data?.main_role || data?.main_role?.id || "",
      });
    }
  }, [data, dataIsEmpty, form]);

  const mUpdateUser = useMutation({
    mutationFn: async (payload: {
      userId: string;
      name: string;
      auth_type: string;
      gender?: string;
      birth?: string;
      password?: string;
      role_ids?: string[];
      main_role?: string;
    }) => {
      const body: any = {
        name: payload.name,
        auth_type: payload.auth_type,
        role_ids: payload.role_ids,
      };

      if (payload.auth_type === "local" && payload.password) {
        body.password = payload.password;
      }
      if (payload.gender) body.gender = payload.gender;
      if (payload.birth) body.birth = payload.birth;
      if (payload.main_role) body.main_role = payload.main_role;

      const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/users/${payload.userId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw err;
      }

      return await res.json();
    },
    onSuccess: async (res: { data: { email: string } }) => {
      const userEmail = res?.data?.email;

      if (!userEmail) {
        toast.error("An error occured while updating user");
        setIsLocked(false);
        return;
      }

      if (user_id === profile?.id || user_id === profile?.user) {
        setProfile({
          ...profile,
          ...res?.data,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["user-detail", user_id] });
      queryClient.invalidateQueries({ queryKey: ["user-role-detail", user_id] });
      queryClient.invalidateQueries({ queryKey: ["users-list"] });

      toast.success("User updated successfully. Redirecting...");
      setTimeout(() => router.push("/admin/manage-users"), 1500);
    },

    onError: (err: any) => {
      toast.error(err?.message || "Failed updating user");
      setIsLocked(false);
    },
  });

  const onSubmit = form.handleSubmit(() => {
    if (dataIsEmpty) return;
    setConfirmOpen(true);
  });

  const confirmSubmit = async () => {
    const values = form.getValues();
    setIsLocked(true);

    const birth_trimmed = data?.birth ? data?.birth.split("T")[0] : undefined;
    const rolesChanged = !areArraysEqual(initialRoleIds, value);
    const mainRoleFromData = data?.main_role || data?.main_role?.id || "";

    let auth_typeFromData = data?.auth_type || data?.auth_type || "local";
    if (typeof auth_typeFromData === "string") {
      auth_typeFromData = auth_typeFromData.trim().toLowerCase();
      if (auth_typeFromData === "telkom_auth") auth_typeFromData = "telkom-auth";
    }

    const genderFromData = data?.gender || "unspecified";

    const userChanged =
      values.name?.trim() !== data?.name?.trim() ||
      values.gender !== genderFromData ||
      values.birth !== birth_trimmed ||
      values.auth_type !== auth_typeFromData ||
      values.password !== "" ||
      values.mainRole !== mainRoleFromData;

    if (!userChanged && !rolesChanged) {
      toast.info("No changes were made");
      setIsLocked(false);
      return;
    }

    await mUpdateUser.mutateAsync({
      userId: user_id,
      name: values.name ?? "",
      auth_type: values.auth_type,
      gender: values.gender ?? "unspecified",
      birth: values.birth ?? "",
      password: values.password ?? "",
      role_ids: value ?? [],
      main_role: values.mainRole ?? "",
    });
  };

  if (isLoading || loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />

        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />

        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />

        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />

        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError) {
    return null;
  }

  return (
    <div className="w-full max-w-md">
      <Button variant="default" className="mb-4" onClick={() => router.back()}>
        Back
      </Button>

      <h1 className="text-lg font-semibold">Edit User</h1>

      <form className="space-y-4 mt-4" onSubmit={onSubmit}>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>
                Name<span className="text-destructive">*</span>
              </FieldLabel>
              <Input {...field} disabled={isLocked || dataIsEmpty} />
              {fieldState.error && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>
                Email<span className="text-destructive">*</span>
              </FieldLabel>
              <Input {...field} disabled={true} />
              {fieldState.error && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="auth_type"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>
                Authentication Type<span className="text-destructive">*</span>
              </FieldLabel>

              <Select
                key={field.value ?? "local"}
                disabled={isLocked || dataIsEmpty}
                value={field.value ?? "local"}
                onValueChange={(val) => {
                  field.onChange(val);
                  if (val === "telkom-auth") {
                    form.clearErrors("password");
                    form.setValue("password", "");
                  } else if (val === "local" && form.getValues("originalauth_type") === "telkom-auth") {
                    form.trigger("password");
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select auth type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="local">Local</SelectItem>
                  <SelectItem value="telkom-auth">Telkom Auth</SelectItem>
                </SelectContent>
              </Select>

              {fieldState.error && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="gender"
          control={form.control}
          render={({ field, fieldState }) => {
            const isUnspecified = field.value === "unspecified";

            return (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Gender</FieldLabel>

                <Select
                  key={field.value ?? "unspecified"}
                  value={field.value ?? "unspecified"}
                  disabled={isLocked || dataIsEmpty}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger
                    className={isUnspecified ? "text-muted-foreground" : "text-foreground"}
                  >
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unspecified" className="text-muted-foreground">
                      Unspecified
                    </SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                  </SelectContent>
                </Select>

                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            );
          }}
        />

        <Controller
          name="birth"
          control={form.control}
          render={({ field, fieldState }) => {
            const dateValue = field.value ? new Date(field.value) : undefined;

            return (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Birthday</FieldLabel>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={isLocked || dataIsEmpty}
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateValue ? format(dateValue, "yyyy-MM-dd") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateValue}
                      onSelect={(date) => {
                        if (!date) return;
                        field.onChange(format(date, "yyyy-MM-dd"));
                      }}
                      captionLayout="dropdown"
                      fromYear={1900}
                      toYear={new Date().getFullYear()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>

                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            );
          }}
        />

        {auth_typeWatch === "local" && (
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => {
              const password = field.value ?? "";
              const showChecks = password.length > 0;
              const checks = passwordChecks(password);

              const isSwitchingToLocal = form.getValues("originalauth_type") === "telkom-auth";

              const CheckItem = ({ ok, label }: { ok: boolean; label: string }) => (
                <div
                  className={`text-xs flex items-center gap-2 ${ok ? "text-green-600" : "text-muted-foreground"
                    }`}
                >
                  {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  <span>{label}</span>
                </div>
              );

              return (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>
                    New Password{isSwitchingToLocal && <span className="text-destructive">*</span>}
                  </FieldLabel>

                  <Input
                    {...field}
                    onChange={(e) => {
                      field.onChange(e.target.value.replace(/\s+/g, ""));
                    }}
                    disabled={isLocked || dataIsEmpty}
                    type="password"
                    placeholder={isSwitchingToLocal ? "Enter new password" : "Leave blank to keep current password"}
                  />


                  <div
                    className={`
                      overflow-hidden transition-all duration-300 ease-out
                      ${showChecks ? "max-h-40 opacity-100 mt-2" : "max-h-0 opacity-0"}
                    `}
                  >
                    <div className="mb-2">
                      <p className="text-[10px] font-normal leading-tight text-muted-foreground uppercase">
                        Note: Setting a new password will require the user to change it on their next login for security.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <CheckItem ok={checks.length} label="At least 8 characters" />
                      <CheckItem ok={checks.uppercase} label="Uppercase letter" />
                      <CheckItem ok={checks.lowercase} label="Lowercase letter" />
                      <CheckItem ok={checks.number} label="Number" />
                      <CheckItem ok={checks.symbol} label="Symbol" />
                    </div>
                  </div>

                  {fieldState.error && <FieldError errors={[fieldState.error]} />}
                </Field>
              );
            }}
          />
        )}

        <Controller
          name="role"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>
                Role<span className="text-destructive">*</span>
              </FieldLabel>
              <Transfer dataSource={roleItems} value={value} onChange={setValue} />
              {fieldState.error && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="mainRole"
          control={form.control}
          render={({ field, fieldState }) => {
            const availableRoles = roleItems.filter((r: any) => value.includes(r.key as string));
            const isDisabled = isLocked || dataIsEmpty || availableRoles.length === 0;

            return (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Main Role</FieldLabel>
                <Select
                  key={field.value || "empty-main"}
                  value={field.value || ""}
                  disabled={isDisabled}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={availableRoles.length === 0 ? "Select roles first" : "Select main role"} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableRoles.map((role: any) => (
                      <SelectItem key={role.key} value={role.key as string}>
                        {role.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            );
          }}
        />

        <Button
          className="w-full mt-4"
          disabled={isLocked || dataIsEmpty}
          type="submit"
        >
          {isLocked && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLocked ? "Saving..." : "Save Changes"}
        </Button>
      </form>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update User?</AlertDialogTitle>
            <AlertDialogDescription>
              Make sure all information is correct before saving changes.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmOpen(false);
                confirmSubmit();
              }}
            >
              Save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}