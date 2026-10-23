import React from "react";
import Image from "next/image";
import Link from "next/link";
import logo from "../../public/images/logo.png";
import logo1 from "../../public/images/logo1.png";

export function Logo({
  className = "h-9 md:h-11 w-auto",
}: {
  className?: string;
}) {
  return (
    <div className="flex items-center">
      <Image
        src={logo}
        alt="Tradinglekha Logo"
        width={350}
        height={80}
        className={`object-contain dark:hidden ${className}`}
        priority
      />
      <Image
        src={logo1}
        alt="Tradinglekha Logo"
        width={300}
        height={70}
        className={`object-contain hidden dark:block ${className}`}
        priority
      />
    </div>
  );
}

export function LogoLink({
  className = "h-9 md:h-11 w-auto transform origin-left",
  isCollapsed = false,
}: {
  className?: string;
  isCollapsed?: boolean;
}) {
  return (
    <Link href="/" className="relative flex items-center h-12 w-full transition-opacity hover:opacity-90">
      {/* Full Logo */}
      <div className={`absolute left-0 transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 scale-75 -translate-x-4 pointer-events-none' : 'opacity-100 scale-[1.2] md:scale-[1.3] translate-x-0'}`}>
        <Image
          src="/images/logo.png"
          alt="Tradinglekha Logo"
          width={400}
          height={100}
          className={`object-contain dark:hidden ${className}`}
          priority
        />
        <Image
          src="/images/logo1.png"
          alt="Tradinglekha Logo"
          width={400}
          height={100}
          className={`object-contain hidden dark:block ${className}`}
          priority
        />
      </div>

      {/* Icon Logo */}
      <div className={`absolute left-0 w-full flex justify-center transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-100 scale-100 translate-x-0' : 'opacity-0 scale-75 translate-x-4 pointer-events-none'}`}>
        <Image
          src="/icon.png"
          alt="Logo"
          width={36}
          height={36}
          className="object-contain rounded-md shadow-sm"
          priority
        />
      </div>
    </Link>
  );
}
