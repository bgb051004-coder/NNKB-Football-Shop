import { Tooltip as TooltipPrimitive } from 'radix-ui';

const TooltipProvider = TooltipPrimitive.Provider;

/** Tên của nút chỉ có biểu tượng. Nút vẫn phải có aria-label hoặc chữ sr-only. */
function Tooltip({ label, side = 'top', children }) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal><TooltipPrimitive.Content side={side} sideOffset={6} className="z-50 rounded-md bg-foreground px-3 py-2 text-xs text-background">{label}</TooltipPrimitive.Content></TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export { Tooltip, TooltipProvider };
