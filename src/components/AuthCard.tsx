import React from "react";
import { LogoIcon } from "./LogoIcon";

interface AuthCardProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export default function AuthCard({ children, title, subtitle }: AuthCardProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Top accent strip */}
        <div className="h-2 w-full bg-plum-800"></div>
        
        <div className="p-8">
          <div className="text-center mb-8 flex flex-col items-center">
            <LogoIcon className="w-12 h-12 mb-3" />
            <h1 className="text-3xl font-serif italic text-plum-800 tracking-tight mb-6">Aurora OBGYNE</h1>
            <h2 className="text-xl font-medium text-slate-900 mb-2">{title}</h2>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>
          
          {children}
        </div>
      </div>
    </div>
  );
}
