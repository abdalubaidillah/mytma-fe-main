"use client";

import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";


import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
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
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { normalizeStringType } from "@/lib/utils";
import useProfile from "@/hooks/zustand/use-profile";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  gender: z.enum(["male", "female"]).optional(),
  birth: z.string().optional().nullable(),
});

export function ProfileForm() {
  const { profile, isLoading, hasHydrated, setProfile } = useProfile();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const queryClient = useQueryClient();

  
  const loading = isLoading || !hasHydrated;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      gender: undefined,
      birth: undefined,
    },
  });


  const dataIsEmpty =
    !profile ||
    !profile?.user;

    
  useEffect(() => {
    if (!profile) return;

    form.reset({
      name: profile?.employee?.employee_name ?? "",
      email: profile?.employee?.personal_email ?? profile?.user ?? "",
      gender: (profile?.employee?.gender as "male" | "female" | undefined) ?? undefined,
      birth: profile?.employee?.date_of_birth ? profile?.employee?.date_of_birth.split("T")[0] : undefined,
    });
  }, [profile, form]);


  const updateUser = useMutation({
    mutationFn: async (body: any) => {
      const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/account/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["user-detail"],
      });
      
      setProfile({
        ...profile,
        employee: {
          ...profile.employee,
          employee_name: form.getValues().name,
          gender: form.getValues().gender || "",
          date_of_birth: form.getValues().birth || "",
          personal_email: form.getValues().email,
        }
      });

      setIsLocked(false);
      setConfirmOpen(false);
      toast.success("Profile has been successfully updated");
    },
    onError: (e: any) => {
      setIsLocked(false);
      toast.error(e?.message);
    },
  });


  const hasChanged = () => {
    const v = form.getValues();
    return (
      v.name !== profile?.employee?.employee_name ||
      normalizeStringType(v.gender) !== normalizeStringType(profile?.employee?.gender) ||
      v.birth !== profile?.employee?.date_of_birth?.split("T")[0]
    );
  };

  const onSave = async () => {
    setIsLocked(true);
    if (!hasChanged()) {
      toast.info("No changes were made");
      setIsLocked(false);
      return;
    }

    await updateUser.mutateAsync(form.getValues());
  };

  if (loading) {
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


  return (
    <div className="space-y-4">
      <Controller
        name="name"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel>Name</FieldLabel>
            <Input {...field} />
            {fieldState.error && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="email"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel>Email</FieldLabel>
            <Input {...field} disabled />
            {fieldState.error && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="gender"
        control={form.control}
        render={({ field }) => (
          <Field>
            <FieldLabel>Gender</FieldLabel>
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        )}
      />

      <Controller
        name="birth"
        control={form.control}
        render={({ field }) => {
          const date = field.value ? new Date(field.value) : undefined;
          return (
            <Field>
              <FieldLabel>Birthday</FieldLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "yyyy-MM-dd") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) =>
                      d && field.onChange(format(d, "yyyy-MM-dd"))
                    }
                  />
                </PopoverContent>
              </Popover>
            </Field>
          );
        }}
      />

      <Button
          className="w-full mt-4"
          disabled={isLocked || dataIsEmpty}
          type="submit"
          onClick={() => setConfirmOpen(true)}
        >
          {isLocked && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLocked ? "Saving..." : "Save Changes"}
        </Button>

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
                onSave();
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
