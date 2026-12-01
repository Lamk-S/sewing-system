import { Loader2, AlertTriangle, Info, AlertCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./dialog"
import { Button } from "./button"

type ConfirmVariant = "default" | "warning" | "danger"

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
  variant?: ConfirmVariant
  isLoading?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  variant = "default",
  isLoading = false,
}: ConfirmDialogProps) {
  const handleCancel = () => {
    if (isLoading) return
    onCancel?.()
    onOpenChange(false)
  }

  const handleConfirm = async () => {
    if (isLoading) return
    await onConfirm()
  }

  const variantConfig = {
    default: {
      icon: Info,
      iconBg: "bg-primary/10 text-primary",
      confirmClass: "bg-primary text-primary-foreground hover:bg-primary/90",
    },
    warning: {
      icon: AlertTriangle,
      iconBg: "bg-amber-100 text-amber-700 border border-amber-200",
      confirmClass: "bg-amber-600 text-white hover:bg-amber-700",
    },
    danger: {
      icon: AlertCircle,
      iconBg: "bg-red-100 text-red-700 border border-red-200",
      confirmClass: "bg-red-600 text-white hover:bg-red-700",
    },
  }[variant]

  const Icon = variantConfig.icon

  return (
    <Dialog open={open} onOpenChange={isLoading ? undefined : onOpenChange}>
      <DialogContent
        className="max-w-md"
        aria-describedby="confirm-dialog-description"
      >
        <DialogHeader>
          <div className="flex items-start gap-4">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${variantConfig.iconBg}`}>
              <Icon size={20} aria-hidden="true" />
            </div>
            <div className="flex-1 space-y-1 text-left">
              <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
              {description && (
                <DialogDescription id="confirm-dialog-description" className="text-left">
                  {description}
                </DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        <DialogFooter className="border-t-0 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
            className="min-h-11"
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className={`min-h-11 ${variantConfig.confirmClass}`}
          >
            {isLoading && <Loader2 size={16} className="animate-spin mr-2" aria-hidden="true" />}
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
