"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Spinner } from "@/components/ui/spinner";
import { UseFormReturn } from "react-hook-form";
import { LoginSchema } from "@/app/auth/login/page";
import { InputPassword } from "@/components/ui/input-password";

import ThemedLogo from "@/components/themed-logo";

export function LoginForm({
  form,
  submit,
  loading,
  className,
  ...props
}: {
  form: UseFormReturn<LoginSchema>;
  submit: (values: LoginSchema) => Promise<void>;
  loading: boolean;
} & React.ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-center items-center gap-2">
            {/* <Image
              src="/telkom-128.png"
              alt="Logo Telkom"
              width={64}
              height={64}
            />
            <h2 className="scroll-m-20 text-3xl font-semibold tracking-tight first:mt-0">
              {process.env.NEXT_PUBLIC_APPLICATION_NAME}
            </h2> */}
            <ThemedLogo width={256} height={128} />
          </CardTitle>
          <CardDescription className="text-center">
            Silakan login menggunakan akun {process.env.NEXT_PUBLIC_APPLICATION_NAME} anda
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username or email</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="example@mail.com"
                        required
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <InputPassword required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button className="w-full" type="submit" disabled={loading}>
                {loading && <Spinner />}
                Submit
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
