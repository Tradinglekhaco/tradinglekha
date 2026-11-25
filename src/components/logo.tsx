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
        width={180}
        height={45}
        className={`object-contain dark:hidden ${className}`}
        priority
      />
      <Image
        src={logo1}
        alt="Tradinglekha Logo"
        width={180}
        height={45}
        className={`object-contain hidden dark:block ${className}`}
      />
    </div>
  );
}

export function LogoLink({
  className = "h-7 w-auto",
  isCollapsed = false,
}: {
  className?: string;
  isCollapsed?: boolean;
}) {
  return (
    <Link href="/" className="relative flex items-center h-10 w-full transition-opacity hover:opacity-90 overflow-hidden">
      {/* Full Logo */}
      <div className={`absolute left-0 flex items-center transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 scale-75 -translate-x-4 pointer-events-none' : 'opacity-100 scale-100 translate-x-0'}`}>
        <Image
          src={logo}
          alt="Tradinglekha Logo"
          width={220}
          height={40}
          className={`object-contain dark:hidden ${className}`}
          priority
        />
        <Image
          src={logo1}
          alt="Tradinglekha Logo"
          width={220}
          height={40}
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
