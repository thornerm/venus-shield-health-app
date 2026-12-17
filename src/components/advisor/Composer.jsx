import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal } from "lucide-react";

export default function Composer({ onSend, disabled }) {
  const [value, setValue] = useState("");

  const submit = (input = value) => {
    const text = input.trim();
    if (!text || disabled) return;
    setValue("");
    onSend(text);
  };

  return (
    <div className="border-t border-border p-3">
      <div className="flex items-end gap-2">
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!e.repeat) submit(e.currentTarget.value);
            }
          }}
          rows={2}
          placeholder="Ask about a policy, or request a compliance review of your configuration..."
          className="min-h-[46px] resize-none bg-transparent text-[13px]"
        />
        <Button onClick={() => submit()} disabled={disabled || !value.trim()} size="icon" className="h-[46px] w-[46px] shrink-0" aria-label="Send message">
          <SendHorizontal className="h-4 w-4" />
        </Button>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">Enter to send, Shift + Enter for a new line. The advisor reads your configuration only, it never changes it.</p>
    </div>
  );
}