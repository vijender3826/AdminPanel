"use client";

const Wrapper = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="min-h-screen bg-app pt-16 lg:ml-64">
      <div className="mx-auto min-h-[calc(100vh-7.5rem)] max-w-[1600px] p-3 md:p-6">{children}</div>
      <footer className="flex flex-wrap items-center justify-center gap-1 border-t border-line px-4 py-4 text-center text-xs text-soft">
        <span>© {new Date().getFullYear()}</span>
        <strong className="text-muted">Collab Skool</strong>
        <span>· Designed by</span>
        <a
          target="_blank"
          rel="noopener noreferrer"
          href="https://www.wayone.co.in"
          className="font-medium text-accent hover:underline"
        >
          WayOne
        </a>
        <span>· All rights reserved.</span>
      </footer>
    </div>
  );
};

export default Wrapper;
