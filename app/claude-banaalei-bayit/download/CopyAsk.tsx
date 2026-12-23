"use client";
import { useState } from "react";
import s from "./members.module.css";

// בועת "מה לכתוב לקלוד" עם כפתור העתקה
export default function CopyAsk({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  };
  return (
    <div className={s.ask}>
      <p className={s.askText}>{text}</p>
      <button type="button" onClick={copy} className={s.copy} aria-label="העתקת הבקשה">
        {done ? "הועתק ✓" : "העתקה"}
      </button>
    </div>
  );
}
