import type { ComponentProps } from "react";
import { assetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

type ImageProps = Omit<ComponentProps<"img">, "src" | "loading"> & {
  src: string;
  fill?: boolean;
  priority?: boolean;
};

export default function Image({
  src,
  alt = "",
  fill = false,
  priority = false,
  className,
  style,
  width,
  height,
  ...props
}: ImageProps) {
  return (
    <img
      {...props}
      src={assetUrl(src)}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={cn(fill && "absolute inset-0 size-full", className)}
      style={style}
    />
  );
}
