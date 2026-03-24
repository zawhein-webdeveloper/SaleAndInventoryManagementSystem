interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 md:p-10 bg-green-50">
      <div className="w-full max-w-sm md:max-w-4xl">
        {children}
      </div>
    </div>
  )
}

