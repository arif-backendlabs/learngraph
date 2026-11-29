import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

export const buttonVariants = cva("button", {
  variants: {
    variant: { primary: "button-primary", quiet: "button-quiet" },
  },
  defaultVariants: { variant: "primary" },
});

type Props = ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, ...props }: Props) {
  return <button data-slot="button" className={buttonVariants({ variant, className })} {...props} />;
}
