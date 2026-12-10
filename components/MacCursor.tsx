import styles from "./MacCursor.module.css";

/**
 * The real macOS cursor for scripted demos: black arrow with a white outline, and the pointing hand over clickables.
 * The parent sets data-mode="arrow" | "pointer", toggles the class "is-down" for a press, and translates itself so (0, 0) is the hotspot.
 * Shared by /dialogue/flows and the home card demo.
 */
export default function MacCursor() {
  return (
    <span className={styles.root} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`${styles.img} ${styles.arrow}`} src="/cursors/macos-arrow.svg" alt="" width={32} height={32} draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`${styles.img} ${styles.hand}`} src="/cursors/macos-hand.svg" alt="" width={32} height={32} draggable={false} />
    </span>
  );
}
