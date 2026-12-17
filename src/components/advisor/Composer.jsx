import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal } from "lucide-react";

export default function Composer({ onSend, disabled }) {
  const [value, setValue] = useState("");
  const sendingRef = useRef(false);

  const submit = async (input = value) => {
    const text = input.trim();
    if (!text || disabled || sendingRef.current) return;
    sendingRef.current = true;
    try {
      const sent = await onSend(text);
      if (sent) setValue((current) => current === input ? "" : current);
    } finally {
      sendingRef.current = false;
    }
  };

  return (
    <div className="border-t border-border p-3">
      <div className="flex items-end gap-2">
        <Textarea
          value={value}
          disabled={disabled}
          aria-label="Message the advisor"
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
      <p className="mt-1.5 text-[11px] text-muted-foreground">{disabled ? "Please wait for the advisor to respond." : "Enter to send, Shift + Enter for a new line."}</p>
    </div>
  );
}