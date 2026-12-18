"use client";

import { SpinnerGap } from "@phosphor-icons/react";
import type { VariantProps } from "class-variance-authority";

import {
  buttonVariants,
  Button as ShadCnButton,
} from "@repo/ui/shad-cn/button";

type ButtonProps = React.ComponentProps<typeof ShadCnButton> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };

function Button({
  loading = false,
  children,
  disabled,
  focusableWhenDisabled = true,
  nativeButton,
  ...props
}: ButtonProps) {
  return (
    <ShadCnButton
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled}
      nativeButton={nativeButton ?? !props.render}
      role={props.render && !nativeButton ? "link" : undefined}
      {...props}
    >
      {loading && (
        <SpinnerGap className="animate-spin" data-icon="inline-start" />
      )}
      {children}
    </ShadCnButton>
  );
}

export { Button, buttonVariants };
