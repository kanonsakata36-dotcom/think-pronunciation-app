import Image from "next/image";
import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md";
}

export function Logo({ size = "md" }: LogoProps) {
  const height = size === "sm" ? 28 : 36;
  const width = size === "sm" ? 70 : 90;
  return (
    <Link href="/" aria-label="THiNK トップへ">
      <div className="rounded-xl bg-white px-2 py-1 shadow-sm">
        <Image
          src="/logo.png"
          alt="THiNK"
          width={width}
          height={height}
          style={{ height, width: "auto", objectFit: "contain" }}
          priority
        />
      </div>
    </Link>
  );
}
