"use client";

import { SpinnerGap } from "@phosphor-icons/react";
import type { VariantProps } from "class-variance-authority";

import {
  Button as ShadCnButton,
  buttonVariants,
} from "@/components/shad-cn/button";

type ButtonProps = React.ComponentProps<typeof ShadCnButton> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };

function Button({ loading = false, children, disabled, ...props }: ButtonProps) {
  return (
    <ShadCnButton disabled={disabled || loading} {...props}>
      {loading && (
        <SpinnerGap className="animate-spin" data-icon="inline-start" />
      )}
      {children}
    </ShadCnButton>
  );
}

export { Button, buttonVariants };
