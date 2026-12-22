import { useState } from "react";

export function useCopy() {
  const [copied, setCopied] = useState(null);

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const input = document.createElement("textarea");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  }

  return { copied, copy };
}
