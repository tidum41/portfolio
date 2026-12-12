import { ChevronDownIcon, LoaderArcIcon, SearchIcon } from "./icons";

/** Round 1211 (Mudit): Dialogue's final "Querying participants › N queried" row. Interactive demo only, never in every chat demo. */
export default function QueryingIndicator({ count, pending = false, className }: { count: number; pending?: boolean; className?: string }) {
  return (
    <div className={["dp-querying", className].filter(Boolean).join(" ")} role="status">
      <SearchIcon className="dp-querying__icon" />
      <span className="dp-querying__label">Querying participants</span>
      {pending ? (
        <LoaderArcIcon className="dp-querying__spin" />
      ) : (
        <>
          <ChevronDownIcon className="dp-querying__chev" />
          <span className="dp-querying__count">{count} queried</span>
        </>
      )}
    </div>
  );
}
