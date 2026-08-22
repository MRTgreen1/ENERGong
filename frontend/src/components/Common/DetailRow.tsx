interface DetailRowProps {
  label: string
  value: string
  emphasis?: boolean
}

export function DetailRow({ label, value, emphasis }: DetailRowProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={emphasis ? "font-semibold" : "font-medium"}>
        {value}
      </span>
    </div>
  )
}
