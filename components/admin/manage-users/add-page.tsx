"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState, useMemo, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";

import { Transfer } from "@/components/ui/transfer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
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
import { toast } from "sonner";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";

import { passwordChecks, strongPassword } from "@/lib/utils";

import { Check, X } from "lucide-react";
import useProfile from "@/hooks/zustand/use-profile";

const baseSchema = z.object({
  name: z.string().trim().optional(),
  email: z.string().trim().email("Invalid email"),
  auth_type: z.enum(["local", "telkom-auth"]),
  password: z.string().trim().optional(),
  gender: z.enum(["male", "female", "unspecified"]).optional(),
  birth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Birth date must be YYYY-MM-DD")
    .or(z.literal(""))
    .optional(),
  role: z.object().optional(),
  mainRole: z.string().optional(),
});

const formSchema = baseSchema.superRefine((data, ctx) => {
  if (data.auth_type === "local") {
    if (!data.password || !strongPassword(data.password)) {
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

export default function AddPageManageUsers() {
  const router = useRouter();
  const { isLoading: profileLoading, hasHydrated, setProfile } = useProfile();

  const [isLocked, setIsLocked] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [value, setValue] = useState<string[]>([]);

  const loading = profileLoading || !hasHydrated;

  const queryClient = useQueryClient();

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

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      auth_type: "local",
      password: "",
      gender: "unspecified",
      birth: "",
      mainRole: "",
    },
  });

  const auth_typeWatch = form.watch("auth_type");
  const currentMainRole = form.watch("mainRole");

  useEffect(() => {
    if (currentMainRole && !value.includes(currentMainRole)) {
      form.setValue("mainRole", "");
    }
  }, [value, currentMainRole, form]);

  const mCreateUser = useMutation({
    mutationFn: async (data: FormValues) => {
      const payload = {
        email: data.email,
        auth_type: data.auth_type,
        password: data.auth_type === "local" ? data.password : null,
        name: data.name,
        gender: data.gender,
        birth: data.birth,
        role_ids: value ?? [],
        main_role: data.mainRole ?? "",
      };

      const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw err;
      }

      return await res.json();
    },

    onSuccess: async (res: { data: { id: string } }) => {
      const userId = res?.data?.id;

      if (!userId) {
        toast.error("An error occured while creating user");
        setIsLocked(false);
        return;
      }

      queryClient.invalidateQueries({
        queryKey: ["users-list"],
      });

      toast.success("User created successfully. Redirecting...");
      setTimeout(() => router.push("/admin/manage-users"), 1500);
    },

    onError: (err: any) => {
      toast.error(err?.message || "Failed creating user");
      setIsLocked(false);
    },
  });

  if (loading || isLoadingRoles) {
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

  const onSubmit = form.handleSubmit(() => setShowConfirm(true));

  return (
    <div className="w-full max-w-md">
      <Button variant="default" className="mb-4" onClick={() => router.back()}>
        Back
      </Button>

      <h1 className="text-lg font-semibold">Add User</h1>

      <form className="space-y-4 mt-4" onSubmit={onSubmit}>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Name</FieldLabel>
              <Input {...field} disabled={isLocked} />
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
              <Input {...field} disabled={isLocked} />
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
                disabled={isLocked}
                value={field.value}
                onValueChange={(val) => {
                  field.onChange(val);
                  if (val === "telkom-auth") {
                    form.clearErrors("password");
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

        {auth_typeWatch === "local" && (
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => {
              const password = field.value ?? "";
              const showChecks = password.length > 0;
              const checks = passwordChecks(password);

              const CheckItem = ({
                ok,
                label,
              }: {
                ok: boolean;
                label: string;
              }) => (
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
                    Password<span className="text-destructive">*</span>
                  </FieldLabel>

                  <Input
                    {...field}
                    onChange={(e) => {
                      field.onChange(e.target.value.replace(/\s/g, ""));
                    }}
                    disabled={isLocked}
                    type="password"
                  />

                  <div
                    className={`
                      overflow-hidden transition-all duration-300 ease-out
                      ${showChecks ? "max-h-40 opacity-100 mt-2" : "max-h-0 opacity-0"}
                    `}
                  >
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
                  disabled={isLocked}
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
            )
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
                      disabled={isLocked}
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
            const isDisabled = isLocked || availableRoles.length === 0;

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

        <Button className="w-full mt-4" disabled={isLocked} type="submit">
          {isLocked && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLocked ? "Creating..." : "Create User"}
        </Button>
      </form>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Create User?</AlertDialogTitle>
            <AlertDialogDescription>
              Make sure all information is correct before saving changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsLocked(true);
                mCreateUser.mutate(form.getValues());
              }}
            >
              Create
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}