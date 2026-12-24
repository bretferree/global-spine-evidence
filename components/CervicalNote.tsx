import { CERVICAL_NOTE, CERVICAL_NOTE_TITLE } from "@/content/profile";

/** "About the neck numbers", above the neck results of Surgical Judgment Near You and on every surgeon page. */
export function CervicalNote() {
  return (
    <div className="note" data-testid="cervical-note">
      <p>
        <strong>{CERVICAL_NOTE_TITLE}</strong>
      </p>
      {CERVICAL_NOTE.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </div>
  );
}
