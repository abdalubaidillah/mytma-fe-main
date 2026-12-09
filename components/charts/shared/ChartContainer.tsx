"use client"

export default function ChartContainer({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl bg-white dark:bg-accent p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
          {title}
        </h3>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-100">{subtitle}</p>
        )}
      </div>

      <div className="h-[300px]">{children}</div>
    </div>
  )
}